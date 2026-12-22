---
name: Start-up data refreshes
description: Why start-up data corrections can do nothing without anyone noticing, and how to check them
---
A data correction that runs at server start logs its failure and lets the server continue, so a healthy site does not prove that it ran.

**Why:** the resource type refresh exceeded the 8-second statement limit on the full development data and changed nothing, while the code looked finished.

**How to apply:** run it against a full copy of the development database (create a second database, pg_dump into it, drop it afterwards) and compare rows before and after. After a publish, look for its success line in the logs.
