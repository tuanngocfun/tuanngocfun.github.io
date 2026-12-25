# Nguyen Tuan Ngoc · Portfolio

[Live portfolio](https://tuanngocfun.github.io/) · [Actions](https://github.com/tuanngocfun/tuanngocfun.github.io/actions/workflows/ci-cd.yml) · [Pages settings](https://github.com/tuanngocfun/tuanngocfun.github.io/settings/pages)

## Preview locally

Use Node.js 22.12 or newer, npm and Python 3. From an extracted source ZIP or a Git checkout, run the following commands.

```sh
npm ci
npm start
```

Open [localhost:3400](http://127.0.0.1:3400/). After editing, run `npm run build` again and refresh. The optional Docker preview uses `docker compose up --build` on the same port.

## Update your profile

Edit the JSON files in [public/profile](public/profile). Each build renders them into HTML. The first entry in the experience list also appears at the top of the page.

| File | What it controls |
| --- | --- |
| [about.json](public/profile/about.json) | Name, role, photo, résumé URL, introduction, awards and activities |
| [experiences.json](public/profile/experiences.json) | Teaching role, course, institution and past work. A date such as `From Jan 2027` also appears beside the role at the top of the page. Once the job starts, change it to `Jan 2027 – Present`. |
| [social.json](public/profile/social.json) | Contact labels and URLs. Keep the email and Scholar keys for the quick links. |
| [publications.json](public/profile/publications.json) | Papers in display order, author highlighting, DOI, optional preprint link, venue, pages and illustration |
| [projects.json](public/profile/projects.json) | First three projects, expandable archive, links and tools. Every project needs an `image` relative to `public/`. Use `imageNote` to caption a diagram, a test setup or anything else a visitor could misread. |
| [education.json](public/profile/education.json) and [skills.json](public/profile/skills.json) | Academic history and technical skills |

Publication titles and author order follow [ORCID](https://orcid.org/0009-0002-8306-6269). The venue labels use the event years from [ICDAR 2026](https://dblp.dagstuhl.de/rec/conf/icdar/NguyenTNNLN26.html) and [ICDAR 2025 Workshops](https://dblp.org/rec/conf/icdar/NguyenNDMD25.html). The résumé button opens the existing Google Drive document. Updating the site does not edit that document.

## Architecture and tests

[The build](src/build.jsx) uses React to generate static HTML, creates WebP previews, copies local fonts with their licenses and keeps the original public assets available. The browser receives plain CSS and JavaScript. Navigation and publications work without scripts. Old links such as `#/experience` still resolve with scripts enabled. The seasonal scene pauses off screen. Open **Seasonal effects → Motion** to choose **Follow device** (the default), **Play animation** or **Pause animation**. The last two choices apply only to the landscape and are saved in this browser. **Follow device** respects Reduce Motion, including changes made while the page is open. Choosing **Off** under Season hides the effect regardless of the motion choice. Music waits for Play.

An animated GIF or WebP project image becomes a still of its last frame plus a moving version. The moving one plays by itself unless the device asks for reduced motion, and each has its own play/pause button.

```sh
npm run build
npm test
npx playwright install --with-deps chromium firefox webkit
npm run test:browser
```

Tests check static content, file references, size budgets, calendar behavior, layout from 280 to 1920 CSS pixels, keyboard access, stored preferences, audio requests and navigation without JavaScript. The accessibility scan covers light and dark themes in Chromium. Browser emulation cannot reproduce every physical hinge or mobile Safari version.

## Commit and publish future updates

Use a Git checkout for commits. The source ZIP has no Git history. If starting fresh, run `gh repo clone tuanngocfun/tuanngocfun.github.io` and enter the cloned folder. The example below groups edits to teaching and research separately. Run each commit only when those files changed.

```sh
git switch main
git pull --ff-only
git switch -c profile-update
# Edit the profile files and run the checks above.
git add public/profile/about.json public/profile/experiences.json
git commit -m "content: update teaching and experience"
git add public/profile/publications.json
git commit -m "content: update publications"
git push -u origin profile-update
gh pr create --base main --fill
gh pr checks --watch && gh pr merge --merge
```

Pull requests run the checks without deploying. After a merge, [the workflow](.github/workflows/ci-cd.yml) runs them again on `main`. Only the deployment job can publish the tested artifact to the root of `gh-pages`. Keep Pages set to **Deploy from a branch**, **gh-pages**, **/ (root)**.

Verify both the main workflow and the Pages build under [Actions](https://github.com/tuanngocfun/tuanngocfun.github.io/actions), then open the [site](https://tuanngocfun.github.io/) and check the new content. If a release needs to be undone, revert the merge on a fresh branch with `git revert -m 1 MERGE_SHA`, open a pull request and repeat the checks. Avoid rewriting the deployment branch.
