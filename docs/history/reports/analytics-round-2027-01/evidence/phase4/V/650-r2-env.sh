# my env file, then dummy analytics keys; localhost:5163 is the "production" host
source $TMPDIR/r27-a-env.sh
export PORT=5163 PUBLIC_SITE_URL=http://localhost:5163 DISABLE_BACKGROUND_JOBS=1
export VITE_GA_MEASUREMENT_ID=G-R27ADUMMY0 VITE_MIXPANEL_TOKEN=r27adummymixpaneltoken0000000000
export VITE_POSTHOG_KEY=phc_<REDACTED> VITE_AMPLITUDE_API_KEY=r27adummyamplitudekey00000000000
