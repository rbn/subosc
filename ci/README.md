# Browser releases

The notebook publishes a demo when this workflow commits a version directory to
`rbn/richnyman.com` on main. The website's existing Azure workflow handles deployment.
The subosc workflow finishing does not mean Azure has finished.

## One-time setup

1. Merge the workflow into subosc main. In Actions, select **Publish subosc demo**,
   run from main, enter **v0.1.0** and keep **dry_run** checked. Inspect the artifact.
2. In subosc Settings → Environments, create **notebook**. Under deployment branches
   and tags, allow the branch **main** and tags matching `v*.*.*` only. Restrict
   release tag creation to trusted maintainers with a tag ruleset. Anyone able
   to run arbitrary workflow code on a permitted ref could use this credential.
3. Create an expiring fine-grained token owned by rbn. Select only **richnyman.com**
   and grant repository **Contents** read/write. No workflow editing permissions
   are needed. This token can write website contents beyond the demo folder.
   Save it as the **notebook** environment secret **NOTEBOOK_PUBLISH_TOKEN**
   in subosc. Never add it to a file or log. Rotate before expiry.
4. Run the same manual workflow with **dry_run** unchecked to publish.
   Check the website's Actions run and https://richnyman.com/subosc/0.1.0/
   (replace the version with the one you published).

## Future releases

Merge the browser changes into main before tagging. From an updated main, create
an annotated tag like `git tag -a v0.2.0 -m "Browser update"` and push just the
tag with `git push origin v0.2.0`. A tag pushed before the workflow existed
requires a manual run from main. Do not move existing tags.

Keep the public instructions in web/README.md updated before tagging. The release
includes that README and links to the tagged source. New demo assets must also be
added to the workflow file lists. Each publish writes only the selected version.
Identical reruns leave the site unchanged. If Azure alone fails, rerun its job in
the website repository. If main advanced during publication, run this workflow
again. It never force-pushes.
