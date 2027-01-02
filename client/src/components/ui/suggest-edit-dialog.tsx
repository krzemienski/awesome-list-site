import SubmissionHold, { holdFrom, type Hold } from "@/components/resource/SubmissionHold";
import { duplicateFrom, DuplicateLink } from "@/components/resource/DuplicateUrl";
import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { useLocation } from "wouter";
import { Loader2, Sparkles, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ToastAction } from "@/components/ui/toast";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { ApiError, apiRequest, queryClient } from "@/lib/queryClient";
import { extractFieldErrors, humanizeApiError } from "@/lib/apiError";
import {
  trackResourceEditAiAnalysisRequested,
  trackResourceEditAiSuggestionsApplied,
  trackResourceEditCancelled,
  trackResourceEditStarted,
  trackResourceEditSubmitted,
  type SuggestEditEntryPoint,
} from "@/lib/analytics-contributions";
import type { Resource } from "@shared/schema";
import { NO_HTML_RE, hasVisibleChars, isPlausiblePublicUrl, URL_HOSTNAME_MESSAGE, URL_WHITESPACE_MESSAGE } from "@shared/validation";

// BUG-024 (run14): the HTTPS rule applies to NEW urls only. Legacy resources
// whose canonical URL is still http:// (their https twin is broken — see the
// http-recheck journal) pre-fill the form with that value; an unchanged URL
// must never block an edit to other fields. The no-HTML rule follows suit.
const makeSuggestEditSchema = ({ url: originalUrl, title: originalTitle, description: originalDescription }: { url: string; title: string; description: string }) => z.object({
  // BUG-012 (run25): zero-width/invisible-only values must fail CLIENT-side
  // too (the server already 400s them via resourceTitleSchema).
  title: z.string()
    .min(1, "Title is required")
    .max(200, "Title must be 200 characters or less")
    .refine(hasVisibleChars, "Title must contain visible characters")
    .refine((v) => v === originalTitle || !NO_HTML_RE.test(v), "Title must not contain HTML tags"),
  url: z.string()
    .url("Please enter a valid URL")
    .refine((url) => url === originalUrl || url.startsWith("https://"), {
      message: "New URLs must use HTTPS (keeping the current URL unchanged is fine)"
    })
    // C9-V2-01: the same checks the server applies, so they show inline.
    .refine((url) => url === originalUrl || !/\s/.test(url), URL_WHITESPACE_MESSAGE)
    .refine((url) => url === originalUrl || /\s/.test(url) || isPlausiblePublicUrl(url), URL_HOSTNAME_MESSAGE),
  description: z.string()
    // Run22 BUG-021: an empty description should say it's required, not
    // surface the misleading minimum-length message.
    .min(1, "Description is required")
    .min(10, "Description must be at least 10 characters")
    .max(1000, "Description must be 1000 characters or less")
    .refine(hasVisibleChars, "Description must contain visible characters")
    .refine((v) => v === originalDescription || !NO_HTML_RE.test(v), "Description must not contain HTML tags"),
  category: z.string().min(1, "Please select a category"),
  subcategory: z.string().optional(),
  subSubcategory: z.string().optional(),
});

type SuggestEditFormData = z.infer<ReturnType<typeof makeSuggestEditSchema>>;

function formatWait(seconds: number): string {
  if (seconds < 60) return `${seconds} second${seconds === 1 ? "" : "s"}`;
  if (seconds < 3600) {
    const minutes = Math.ceil(seconds / 60);
    return `${minutes} minute${minutes === 1 ? "" : "s"}`;
  }
  const hours = Math.ceil(seconds / 3600);
  return `${hours} hour${hours === 1 ? "" : "s"}`;
}

// Only transport failures and 5xx are worth retrying as-is. A 4xx (domain not
// allowlisted, page unreadable) or a rate limit carries the server's reason,
// and repeating the same request can't change the answer.
function analyzeFailureToast(error: unknown): { title: string; description: string } {
  if (!(error instanceof ApiError)) {
    return { title: "Analysis Failed", description: "Could not analyze URL with AI. Please try again." };
  }
  if (error.status === 429) {
    return {
      title: "AI analysis limit reached",
      description: error.retryAfterSec
        ? `Try again in ${formatWait(error.retryAfterSec)}.`
        : error.message,
    };
  }
  if (error.status === 503) {
    return { title: "AI analysis is unavailable", description: error.message };
  }
  if (error.status >= 400 && error.status < 500) {
    return { title: "Can't analyze this URL", description: error.message };
  }
  return { title: "Analysis Failed", description: "Could not analyze URL with AI. Please try again." };
}

interface Category {
  id: number;
  name: string;
  slug: string;
}

interface Subcategory {
  id: number;
  name: string;
  slug: string;
  categoryId: number;
}

interface SubSubcategory {
  id: number;
  name: string;
  slug: string;
  subcategoryId: number;
}

interface ClaudeSuggestions {
  suggestedTitle: string;
  suggestedDescription: string;
  suggestedTags: string[];
  suggestedCategory: string;
  suggestedSubcategory?: string;
  suggestedSubSubcategory?: string;
  confidence: number;
  keyTopics: string[];
}

interface SuggestEditDialogProps {
  resource: Resource;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Which opener showed the dialog — recorded on every funnel event. */
  entryPoint: SuggestEditEntryPoint;
}

// BUG-023 (run14): the diff is computed on RESOLVED NAMES (the caller maps
// select IDs back to taxonomy names first). Comparing the stored name against
// the raw select ID made every submit look like a change (no-op edits sailed
// through) and persisted raw IDs like "1089" into proposedChanges/proposedData
// — which the admin approve path would then merge into the resource verbatim.
function calculateDiff(original: Resource, updated: SuggestEditFormData): Record<string, { old: unknown; new: unknown }> {
  const diff: Record<string, { old: unknown; new: unknown }> = {};

  // SECURITY FIX: Improved diff calculation with array support (ISSUE 4)
  const EDITABLE_FIELDS = ['title', 'description', 'url', 'tags', 'category', 'subcategory', 'subSubcategory'] as const;

  // null / undefined / "" are the same "empty" for comparison purposes
  // (original subcategory NULL pre-fills the form as "").
  const norm = (v: unknown) => (v === null || v === undefined ? "" : v);

  for (const field of EDITABLE_FIELDS) {
    const oldValue = original[field as keyof Resource];
    const newValue = updated[field as keyof SuggestEditFormData];

    // Deep comparison for arrays (tags)
    if (Array.isArray(oldValue) && Array.isArray(newValue)) {
      const oldSorted = [...oldValue].sort().join(',');
      const newSorted = [...newValue].sort().join(',');
      if (oldSorted !== newSorted) {
        diff[field] = { old: oldValue, new: newValue };
      }
    }
    // Regular comparison for scalars
    else if (norm(oldValue) !== norm(newValue)) {
      diff[field] = { old: oldValue, new: newValue };
    }
  }

  return diff;
}

export function SuggestEditDialog({ resource, open, onOpenChange, entryPoint }: SuggestEditDialogProps) {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const { isAuthenticated, isAuthPending, user } = useAuth();
  // R5-030 (run25): AI URL analysis is admin-only (owner decision) — the
  // endpoint 403s for everyone else, so only offer the button to admins.
  const isAdminUser = Boolean(user && (user as any).role === "admin");
  const [claudeSuggestions, setClaudeSuggestions] = useState<ClaudeSuggestions | null>(null);
  const [analyzingWithAI, setAnalyzingWithAI] = useState(false);
  // Analysis is a paid Claude request, so it needs an explicit second step.
  const [confirmAnalyze, setConfirmAnalyze] = useState(false);
  // Friendly copy for a failed submit, shown inline next to the dialog's buttons.
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [hold, setHold] = useState<Hold | null>(null);
  const [duplicateId, setDuplicateId] = useState<number | null>(null);
  const submitButtonRef = useRef<HTMLButtonElement>(null);
  // Bumped when a server field error (duplicate URL) renders under the focused field.
  const [footerNudge, setFooterNudge] = useState(0);
  // LG-042 / D-6: an inline error makes the dialog taller than its scroll area,
  // which pushed the footer (and Submit) out of view. After the error renders,
  // scroll the dialog just far enough to show the footer, but never so far that
  // the field message a field error points at scrolls off the top.
  useEffect(() => {
    if (!submitError && footerNudge === 0) return;
    const footer = submitButtonRef.current?.parentElement;
    const scroller = footer?.closest<HTMLElement>('[role="dialog"]');
    if (!footer || !scroller) return;
    const viewport = scroller.getBoundingClientRect();
    let delta = footer.getBoundingClientRect().bottom - viewport.bottom;
    const fieldMessage = submitError ? null : scroller.querySelector('[id$="-form-item-message"]');
    if (fieldMessage) {
      delta = Math.min(delta, fieldMessage.getBoundingClientRect().top - viewport.top - 8);
    }
    if (delta <= 0) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scroller.scrollBy({ top: delta, behavior: reduceMotion ? "auto" : "smooth" });
  }, [submitError, footerNudge]);
  const analyzeButtonRef = useRef<HTMLButtonElement>(null);
  const cancelAnalysisButtonRef = useRef<HTMLButtonElement>(null);
  const refocusAnalyzeRef = useRef(false);
  // Focus moves after the render that enables/disables the buttons; focusing
  // a still-disabled Analyze button in the click handler drops focus to body.
  useEffect(() => {
    if (confirmAnalyze) {
      cancelAnalysisButtonRef.current?.focus();
    } else if (!analyzingWithAI && refocusAnalyzeRef.current) {
      refocusAnalyzeRef.current = false;
      analyzeButtonRef.current?.focus();
    }
  }, [confirmAnalyze, analyzingWithAI]);

  // Funnel analytics. The started event fires once per editable open (the ref
  // survives StrictMode's effect replay); the sign-in wall is not a start.
  const funnelInfo = { resourceId: resource.id, entryPoint };
  const startTrackedRef = useRef(false);
  const aiAppliedRef = useRef(false);
  useEffect(() => {
    if (!open) {
      startTrackedRef.current = false;
      return;
    }
    if (!isAuthenticated || startTrackedRef.current) return;
    startTrackedRef.current = true;
    aiAppliedRef.current = false;
    trackResourceEditStarted({ resourceId: resource.id, entryPoint });
  }, [open, isAuthenticated, resource.id, entryPoint]);

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['/api/categories'],
    enabled: open,
  });

  const { data: subcategories = [] } = useQuery<Subcategory[]>({
    queryKey: ['/api/subcategories'],
    enabled: open,
  });

  const { data: subSubcategories = [] } = useQuery<SubSubcategory[]>({
    queryKey: ['/api/sub-subcategories'],
    enabled: open,
  });

  const form = useForm<SuggestEditFormData>({
    resolver: zodResolver(makeSuggestEditSchema({
      url: resource.url || "",
      title: resource.title || "",
      description: resource.description || "",
    })),
    defaultValues: {
      title: resource.title || "",
      url: resource.url || "",
      description: resource.description || "",
      category: "",
      subcategory: "",
      subSubcategory: "",
    },
  });

  // Each open starts from the resource's current values. Cancel used to leave
  // edited (even invalid) fields and their errors behind for the next open.
  // Declared before the taxonomy effects so their setValue calls land after it.
  useEffect(() => {
    if (!open) return;
    form.reset({
      title: resource.title || "",
      url: resource.url || "",
      description: resource.description || "",
      category: "",
      subcategory: "",
      subSubcategory: "",
    });
    setClaudeSuggestions(null);
    setSubmitError(null);
    setHold(null);
    // Deliberately keyed to open + resource identity only: re-running when the
    // same resource's fields refetch mid-edit would wipe the user's typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, resource.id]);

  // A failed submit's message goes away as soon as the user edits a field
  // (type "change" is user input; programmatic setValue calls do not clear it).
  useEffect(() => {
    const subscription = form.watch((_values, { type }) => {
      if (type === "change") setSubmitError(null);
    });
    return () => subscription.unsubscribe();
  }, [form]);

  useEffect(() => {
    if (open && categories.length > 0) {
      const matchedCategory = categories.find(
        c => c.name.toLowerCase() === resource.category?.toLowerCase() ||
             c.slug === resource.category?.toLowerCase().replace(/\s+/g, '-')
      );
      if (matchedCategory) {
        form.setValue('category', matchedCategory.id.toString());
      }
    }
  }, [open, categories, resource.category, form]);

  // Read during render so react-hook-form subscribes to it (a first read
  // inside an event handler would stay false).
  const formChanged = form.formState.isDirty;

  // Every user-initiated close (Cancel, Esc, overlay, ✕) goes through here;
  // the submit success path calls onOpenChange directly and is not a cancel.
  const handleDialogOpenChange = (next: boolean) => {
    // A close while the submit is in flight is not an abandonment: the
    // success path records it as submitted.
    if (!next && open && !submitMutation.isPending) {
      trackResourceEditCancelled(funnelInfo, {
        formChanged,
        aiSuggestionsApplied: aiAppliedRef.current,
      });
    }
    onOpenChange(next);
  };

  const watchedCategoryId = form.watch('category');
  const watchedSubcategoryId = form.watch('subcategory');

  useEffect(() => {
    const selectedCategoryId = watchedCategoryId;
    if (open && subcategories.length > 0 && selectedCategoryId && resource.subcategory) {
      const matchedSubcategory = subcategories.find(
        s => s.categoryId === parseInt(selectedCategoryId) &&
             (s.name.toLowerCase() === resource.subcategory?.toLowerCase() ||
              s.slug === resource.subcategory?.toLowerCase().replace(/\s+/g, '-'))
      );
      if (matchedSubcategory) {
        form.setValue('subcategory', matchedSubcategory.id.toString());
      }
    }
  }, [open, subcategories, resource.subcategory, watchedCategoryId, form]);

  useEffect(() => {
    const selectedSubcategoryId = watchedSubcategoryId;
    if (open && subSubcategories.length > 0 && selectedSubcategoryId && resource.subSubcategory) {
      const matchedSubSubcategory = subSubcategories.find(
        s => s.subcategoryId === parseInt(selectedSubcategoryId) &&
             (s.name.toLowerCase() === resource.subSubcategory?.toLowerCase() ||
              s.slug === resource.subSubcategory?.toLowerCase().replace(/\s+/g, '-'))
      );
      if (matchedSubSubcategory) {
        form.setValue('subSubcategory', matchedSubSubcategory.id.toString());
      }
    }
  }, [open, subSubcategories, resource.subSubcategory, watchedSubcategoryId, form]);

  const selectedCategory = form.watch("category");
  const selectedSubcategory = form.watch("subcategory");

  const filteredSubcategories = subcategories.filter(
    (sub) => {
      const categoryId = selectedCategory ? parseInt(selectedCategory) : null;
      return categoryId ? sub.categoryId === categoryId : false;
    }
  );

  const filteredSubSubcategories = subSubcategories.filter(
    (subSub) => {
      const subcategoryId = selectedSubcategory ? parseInt(selectedSubcategory) : null;
      return subcategoryId ? subSub.subcategoryId === subcategoryId : false;
    }
  );

  // C5-V2-01: analyze the URL in the field (the user's proposed URL), not the
  // stored one; an invalid field shows its own validation instead of a request.
  const requestAnalyzeWithAI = async () => {
    if (!(await form.trigger("url"))) return;
    setConfirmAnalyze(true);
  };

  const cancelAnalyzeWithAI = () => {
    refocusAnalyzeRef.current = true;
    setConfirmAnalyze(false);
  };

  const handleAnalyzeWithAI = async () => {
    refocusAnalyzeRef.current = true;
    setConfirmAnalyze(false);
    if (!(await form.trigger("url"))) return;
    setAnalyzingWithAI(true);
    try {
      const response = await apiRequest('/api/claude/analyze', {
        method: 'POST',
        body: JSON.stringify({ url: form.getValues("url") }),
      });
      
      if (response.available === false) {
        trackResourceEditAiAnalysisRequested(funnelInfo, "unavailable");
        toast({
          title: "AI Analysis Not Available",
          description: "Claude AI service is not configured. Please enter details manually.",
          variant: "default",
        });
        return;
      }
      
      setClaudeSuggestions(response);
      trackResourceEditAiAnalysisRequested(funnelInfo, "succeeded");
      toast({
        title: "AI Analysis Complete",
        description: `Suggestions generated with ${Math.round(response.confidence * 100)}% confidence`,
      });
    } catch (error) {
      trackResourceEditAiAnalysisRequested(funnelInfo, "failed");
      toast({ ...analyzeFailureToast(error), variant: "destructive" });
    } finally {
      setAnalyzingWithAI(false);
    }
  };

  const handleApplySuggestions = () => {
    if (!claudeSuggestions) return;
    let appliedFieldCount = 0;
    
    if (claudeSuggestions.suggestedTitle) {
      form.setValue('title', claudeSuggestions.suggestedTitle);
      appliedFieldCount += 1;
    }
    if (claudeSuggestions.suggestedDescription) {
      form.setValue('description', claudeSuggestions.suggestedDescription);
      appliedFieldCount += 1;
    }
    if (claudeSuggestions.suggestedCategory) {
      const matchingCategory = categories.find(
        c => c.name.toLowerCase() === claudeSuggestions.suggestedCategory.toLowerCase()
      );
      if (matchingCategory) {
        // A new parent invalidates the levels below it, as when a person picks one.
        if (form.getValues('category') !== matchingCategory.id.toString()) {
          form.setValue('subcategory', '');
          form.setValue('subSubcategory', '');
        }
        form.setValue('category', matchingCategory.id.toString());
        form.clearErrors(["category", "subcategory", "subSubcategory"]);
        appliedFieldCount += 1;
        if (claudeSuggestions.suggestedSubcategory) {
          const matchingSubcategory = subcategories.find(
            s => s.categoryId === matchingCategory.id &&
                 s.name.toLowerCase() === claudeSuggestions.suggestedSubcategory!.toLowerCase()
          );
          if (matchingSubcategory) {
            if (form.getValues('subcategory') !== matchingSubcategory.id.toString()) {
              form.setValue('subSubcategory', '');
            }
            form.setValue('subcategory', matchingSubcategory.id.toString());
            appliedFieldCount += 1;
            if (claudeSuggestions.suggestedSubSubcategory) {
              const matchingSubSub = subSubcategories.find(
                ss => ss.subcategoryId === matchingSubcategory.id &&
                      ss.name.toLowerCase() === claudeSuggestions.suggestedSubSubcategory!.toLowerCase()
              );
              if (matchingSubSub) {
                form.setValue('subSubcategory', matchingSubSub.id.toString());
                appliedFieldCount += 1;
              }
            }
          }
        }
      }
    }
    aiAppliedRef.current = true;
    setSubmitError(null);
    setHold(null);
    trackResourceEditAiSuggestionsApplied(funnelInfo, appliedFieldCount);
    
    toast({
      title: "AI Suggestions Applied",
      description: "Review the changes before submitting",
    });
  };

  // BUG-023 (run14): resolve select IDs back to taxonomy NAMES before diffing
  // and submitting — the edit queue stores/merges these values verbatim, and
  // the old→new diff must compare like with like or no-op submits pass.
  const idToName = (list: { id: number; name: string }[], id?: string) =>
    id ? list.find((x) => x.id.toString() === id)?.name ?? id : "";

  const submitMutation = useMutation({
    mutationFn: async ({ data, changedFields }: { data: SuggestEditFormData; changedFields: string[] }) => {
      // C01/C02: send ONE value map of the changed fields only. The server
      // derives the reviewed diff from it against the stored resource, and
      // AI analysis output is never sent (Analyze/Apply only fills the form).
      const proposedData = Object.fromEntries(
        changedFields.map((field) => [field, data[field as keyof SuggestEditFormData] ?? ""]),
      );
      return apiRequest(`/api/resources/${resource.id}/edits`, {
        method: 'POST',
        body: JSON.stringify({ proposedData }),
      });
    },
    onSuccess: (_data, { changedFields }) => {
      // Task #232: edit-suggestion event (ids only, no content — proposed
      // text may quote external material).
      trackResourceEditSubmitted(funnelInfo, {
        changedFieldCount: changedFields.length,
        aiSuggestionsApplied: aiAppliedRef.current,
      });
      toast({
        title: "Edit Suggestion Submitted",
        description: "Your edit is pending review and now appears in your contribution timeline.",
        action: (
          <ToastAction
            altText="View your contributions"
            onClick={() => setLocation("/contributions")}
          >
            View status
          </ToastAction>
        ),
      });
      onOpenChange(false);
      form.reset();
      setClaudeSuggestions(null);
      void queryClient.invalidateQueries({ queryKey: ['/api/resources'] });
      void queryClient.invalidateQueries({ queryKey: ['/api/user/contributions'] });
    },
    onError: (error: Error, { data }) => {
      // C05: a duplicate URL is a field problem — explain it next to the URL.
      const duplicate = duplicateFrom(error);
      if (duplicate) {
        setDuplicateId(duplicate.conflictingResourceId);
        form.setError("url", { type: "duplicate", message: duplicate.message }, { shouldFocus: true });
        setFooterNudge(n => n + 1);
        return;
      }
      const held = holdFrom(error);
      if (held) {
        setHold(held);
        return;
      }
      // A refused category level belongs on its own select; a level with no
      // options has no select on screen, so it stays in the inline message.
      const fieldErrors = extractFieldErrors(error);
      const shown = {
        category: true,
        subcategory: filteredSubcategories.length > 0,
        subSubcategory: filteredSubSubcategories.length > 0,
      };
      // The person can pick again while the request runs; a refusal of the
      // old value belongs in the inline message, not on the new pick.
      const lists = { category: categories, subcategory: subcategories, subSubcategory: subSubcategories };
      const level = (["category", "subcategory", "subSubcategory"] as const).find(
        (name) => shown[name] && fieldErrors?.[name] && idToName(lists[name], form.getValues(name)) === data[name],
      );
      if (level) {
        form.setError(level, { type: "server", message: fieldErrors?.[level] }, { shouldFocus: true });
        setFooterNudge(n => n + 1);
        return;
      }
      // BUG-007 (run14): map raw "STATUS: body" API errors to friendly copy.
      // LG-039: the dialog stays open, and a toast fixed bottom-right sat on
      // top of its Submit button for ~5 s at 1280, so the failure is shown
      // inline next to the buttons instead.
      setSubmitError(humanizeApiError(error, "Failed to submit edit suggestion. Please try again."));
    },
  });

  const onSubmit = (data: SuggestEditFormData) => {
    const resolved: SuggestEditFormData = {
      ...data,
      category: idToName(categories, data.category),
      subcategory: idToName(subcategories, data.subcategory),
      subSubcategory: idToName(subSubcategories, data.subSubcategory),
    };

    const proposedChanges = calculateDiff(resource, resolved);
    if (Object.keys(proposedChanges).length === 0) {
      setSubmitError("No changes to submit. Edit a field first.");
      return;
    }

    setSubmitError(null);
    setHold(null);
    submitMutation.mutate({ data: resolved, changedFields: Object.keys(proposedChanges) });
  };

  // Opened before the auth check answered: a signed-in member must never see
  // the sign-in wall just because their session is still being confirmed.
  if (!isAuthenticated && isAuthPending) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md" aria-busy="true">
          <DialogHeader>
            <div className="eyebrow" aria-hidden>{"// Suggest edit"}</div>
            <DialogTitle className="font-display text-2xl font-medium tracking-tight">
              Suggest <em className="not-italic" style={{ fontStyle: 'italic', color: 'var(--accent-ink)' }}>edit</em>
            </DialogTitle>
            <DialogDescription role="status" data-testid="suggest-edit-auth-pending">
              Checking your sign-in…
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  if (!isAuthenticated) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            {/* BUG-048 (run14): user-facing copy, not dev jargon */}
            <div className="eyebrow" aria-hidden>{"// Sign in required"}</div>
            <DialogTitle className="font-display text-2xl font-medium tracking-tight">
              Sign in <em className="not-italic" style={{ fontStyle: 'italic', color: 'var(--accent-ink)' }}>required</em>
            </DialogTitle>
            <DialogDescription>
              Please sign in to suggest edits for this resource. This helps us maintain the quality of our curated list and track contributions.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-4">
            <Card>
              <CardContent className="p-4">
                <p className="text-sm mb-4" style={{ color: 'var(--text-2)' }}>
                  We value your input! Once signed in, you can propose updates to titles, descriptions, categories, and more.
                </p>
                {/* BUG-001 (run14): /auth was a 404 — route to the real login
                    page and come back here afterwards via ?next= */}
                <Button
                  className="w-full"
                  onClick={() => {
                    const next = encodeURIComponent(
                      window.location.pathname + window.location.search,
                    );
                    window.location.href = `/sign-in?redirect_url=${next}`;
                  }}
                  data-testid="button-login-redirect"
                >
                  Sign in
                </Button>
              </CardContent>
            </Card>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="eyebrow" aria-hidden>{"// Suggest edit"}</div>
          <DialogTitle className="font-display text-2xl font-medium tracking-tight">
            Suggest <em className="not-italic" style={{ fontStyle: 'italic', color: 'var(--accent-ink)' }}>edit</em>
            <span className="block text-sm font-body font-normal mt-1" style={{ color: 'var(--text-2)' }}>
              for “{resource.title}”
            </span>
          </DialogTitle>
          <DialogDescription>
            Propose changes to this resource. Your suggestions will be reviewed by admins.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={(event) => void form.handleSubmit(onSubmit)(event)} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Resource title"
                      {...field}
                      data-testid="input-edit-title"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="url"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>URL</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="https://example.com"
                      {...field}
                      data-testid="input-edit-url"
                    />
                  </FormControl>
                  <FormMessage />
                  {fieldState.error?.type === "duplicate" && <DuplicateLink id={duplicateId} />}
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Describe the resource..."
                      rows={4}
                      {...field}
                      data-testid="input-edit-description"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category</FormLabel>
                  {/* C3-V2-01: a new parent invalidates the child picks, or the
                      form would submit e.g. Encoding & Codecs › Roku. */}
                  <Select
                    onValueChange={(value) => {
                      if (value !== field.value) {
                        form.setValue("subcategory", "");
                        form.setValue("subSubcategory", "");
                        form.clearErrors(["subcategory", "subSubcategory"]);
                      }
                      field.onChange(value);
                    }}
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger ref={field.ref} data-testid="select-edit-category">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem key={category.id} value={category.id.toString()}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {filteredSubcategories.length > 0 && (
              <FormField
                control={form.control}
                name="subcategory"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Subcategory (Optional)</FormLabel>
                    <Select
                      onValueChange={(value) => {
                        if (value !== field.value) {
                          form.setValue("subSubcategory", "");
                          form.clearErrors("subSubcategory");
                        }
                        field.onChange(value);
                      }}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger ref={field.ref} data-testid="select-edit-subcategory">
                          <SelectValue placeholder="Select subcategory" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {filteredSubcategories.map((subcategory) => (
                          <SelectItem key={subcategory.id} value={subcategory.id.toString()}>
                            {subcategory.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {filteredSubSubcategories.length > 0 && (
              <FormField
                control={form.control}
                name="subSubcategory"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sub-subcategory (Optional)</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger ref={field.ref} data-testid="select-edit-subsubcategory">
                          <SelectValue placeholder="Select sub-subcategory" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {filteredSubSubcategories.map((subSubcategory) => (
                          <SelectItem key={subSubcategory.id} value={subSubcategory.id.toString()}>
                            {subSubcategory.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {/* R5-030 (run25): AI analysis is admin-only by owner decision —
                the endpoint 403s for non-admins, so don't offer the button. */}
            <div className="flex gap-2 pt-2">
              {isAdminUser && (
              <Button
                type="button"
                variant="outline"
                ref={analyzeButtonRef}
                onClick={() => void requestAnalyzeWithAI()}
                disabled={analyzingWithAI || confirmAnalyze}
                aria-expanded={confirmAnalyze}
                aria-controls="analyze-ai-confirm"
                data-testid="button-analyze-ai"
              >
                {analyzingWithAI ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    Analyze with AI
                  </>
                )}
              </Button>
              )}

              {claudeSuggestions && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleApplySuggestions}
                  data-testid="button-apply-suggestions"
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Apply AI Suggestions
                </Button>
              )}
            </div>

            {isAdminUser && confirmAnalyze && (
              <div
                id="analyze-ai-confirm"
                role="group"
                aria-labelledby="analyze-ai-confirm-text"
                className="space-y-3 rounded-md border border-[var(--border)] bg-[var(--surface)] p-3"
                data-testid="panel-analyze-ai-confirm"
              >
                <p id="analyze-ai-confirm-text" className="text-sm">
                  This sends the URL to Claude as a paid request and counts toward your daily AI analysis limit.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    onClick={() => void handleAnalyzeWithAI()}
                    data-testid="button-confirm-analyze-ai"
                  >
                    Run analysis
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    ref={cancelAnalysisButtonRef}
                    onClick={cancelAnalyzeWithAI}
                    data-testid="button-cancel-analyze-ai"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            {claudeSuggestions && (
              <Card className="bg-muted/50">
                <CardContent className="pt-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-semibold">AI Suggestions</h4>
                      <Badge variant="secondary">
                        {Math.round(claudeSuggestions.confidence * 100)}% confidence
                      </Badge>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Title:</p>
                      <p className="text-sm text-muted-foreground">{claudeSuggestions.suggestedTitle}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Description:</p>
                      <p className="text-sm text-muted-foreground">{claudeSuggestions.suggestedDescription}</p>
                    </div>
                    {claudeSuggestions.keyTopics.length > 0 && (
                      <div>
                        <p className="text-sm font-medium">Key Topics:</p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {claudeSuggestions.keyTopics.map((topic, i) => (
                            <Badge key={i} variant="outline" className="text-xs">
                              {topic}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {submitError && (
              <p
                role="alert"
                className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm font-medium text-destructive"
                data-testid="text-submit-error"
              >
                {submitError}
              </p>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleDialogOpenChange(false)}
                data-testid="button-cancel-edit"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                ref={submitButtonRef}
                disabled={submitMutation.isPending}
                data-testid="button-submit-edit"
              >
                {submitMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  "Submit Edit Suggestion"
                )}
              </Button>
            </DialogFooter>
          </form>
          {hold ? (
            <SubmissionHold
              hold={hold}
              submitLabel="Submit Edit Suggestion"
              onConfirmed={() => setHold({ reason: "confirmed" })}
            />
          ) : null}
        </Form>
      </DialogContent>
    </Dialog>
  );
}
