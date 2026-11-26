# NeutrinoHit Reveal Shared Assets

Shared footer and reusable RevealJS components for Quarto talks and lectures.

The canonical copy lives here. Local copies are stored in each lecture/talk
repository so `quarto preview` works without waiting for GitHub Pages.

The sync target list is defined in `../../scripts/sync_reveal_assets.py`. It
copies the common Reveal files into each project-level `shared/reveal/`
directory and the common Reveal SCSS into project-level `shared/styles/`.

After editing the footer script, timed captions script, logo, shared component
CSS, or shared Reveal SCSS, check and then refresh named consumers from
`neutrinohit-map`:

```bash
python scripts/sync_reveal_assets.py --check --all
python scripts/sync_reveal_assets.py --target talks --target gravity
```

Files with uncommitted changes in the consumer repository and copies marked
as held are not overwritten without `--force`. Running the script without
`--target`/`--all` keeps the historical default set (see the main README).

Every presentation must define where the footer's context button returns. Add a
stable anchor to the relevant `neutrinohit-map` page, register the absolute URL
in `scripts/reveal_context_targets.json`, and use that URL in a project-level
`_quarto.yml` or directory-level `_metadata.yml`.

```yaml
format:
  revealjs:
    include-after-body:
      text: |
        <script data-external="1" data-context-home="https://neutrinohit.github.io/ru/education.html#qft" data-context-home-label="Карта курса КТП" src="shared/reveal/neutrinohit-reveal-footer.js"></script>
```

`quarto render` runs `scripts/validate_reveal_context_homes.py` after rendering.
The build fails if a footer script is missing `data-context-home`, is missing
`data-context-home-label`, points to a local page such as `index.html`, or uses
an unregistered/missing anchor.

The footer button URL must be absolute and canonical:

```yaml
format:
  revealjs:
    include-after-body:
      text: |
        <script data-external="1" data-context-home="https://neutrinohit.github.io/ru/outreach.html#birth-life-universe" data-context-home-label="Карта лекции" src="shared/reveal/neutrinohit-reveal-footer.js"></script>
```

The footer script sets the MathJax2 output renderer after RevealJS
initializes MathJax. The default renderer is `CommonHTML`: formulas look as
they did with MathJax 3 and keep their weight on a dark background
(`\mathcal`, `\mathbb` checked, 2026-10-16). `SVG` gives thinner glyphs and
does not depend on web fonts; choose it per presentation if needed. The script
also typesets formulas in the slide-menu titles, which the RevealJS MathJax2
plugin skips.

MathJax 2 matches the formula size to the x-height of the surrounding text,
and it cannot measure text that is not displayed: formulas on hidden slides
and tabs used to come out at half size and jump when shown. The footer
therefore typesets one invisible probe formula on the visible slide, takes its
scale (about 109% with the NeutrinoHit fonts), fixes it
(`CommonHTML.scale`, `matchFontHeight: false`) and typesets the whole deck
once more. Every formula then has its final size at load, shown or not, in
`quarto preview` and on the site alike. If the probe fails (or with the SVG
renderer), a slide or tab is typeset again the first time it is shown.
Lectures need no local workaround for this.

The RevealJS speaker view (key S) sends only the slide and fragment to the
main window. The footer also keeps tabs (`.panel-tabset`) in step: a tab
clicked in the speaker view switches in the main window, and the other way
round, through a `BroadcastChannel` shared by all windows of the same deck.
This matters when a lecture is recorded from the main window while it is
driven from the speaker view.

Do not set `html-math-method: mathjax` in slide metadata: that string selects
the MathJax 3 URL, while the RevealJS math plugin uses the MathJax 2 API and
fails with `Cannot read properties of undefined (reading 'Config')`. Quarto's
RevealJS default (MathJax 2.7.9) needs no setting.

To keep MathJax's own renderer for a particular presentation, pass:

```yaml
format:
  revealjs:
    include-after-body:
      text: |
        <script data-external="1" data-context-home="https://neutrinohit.github.io/ru/education.html#qft" data-context-home-label="Карта курса КТП" data-mathjax-renderer="default" src="shared/reveal/neutrinohit-reveal-footer.js"></script>
```

To choose another MathJax2 renderer explicitly, for example `SVG`, pass:

```yaml
format:
  revealjs:
    include-after-body:
      text: |
        <script data-external="1" data-context-home="https://neutrinohit.github.io/ru/education.html#qft" data-context-home-label="Карта курса КТП" data-mathjax-renderer="SVG" src="shared/reveal/neutrinohit-reveal-footer.js"></script>
```

If a presentation already defines `format.revealjs.logo`, the script moves that
logo into the footer. Otherwise it uses:

```text
shared/reveal/dvnlogo.png
```

The shared dark Reveal SCSS is:

```text
shared/styles/neutrinohit-reveal.scss
```

Shared quiz components live in the canonical CSS file:

```text
assets/reveal/neutrinohit-reveal-quiz.css
```

They were first extracted from the opening audience quiz in
`sciencepop/BirthAndLifeUniverse` so future RevealJS lectures can reuse the
same large, clicker-friendly question/answer layout without copying local CSS.
After syncing, project-level copies live
under:

```text
shared/reveal/neutrinohit-reveal-quiz.css
```

Use the shared quiz CSS from a lecture near its local theme file:

```yaml
format:
  revealjs:
    css:
      - ../shared/reveal/neutrinohit-reveal-quiz.css
      - assets/my-lecture.css
```

The file also contains shared RevealJS slide utilities. Despite the historical
filename, treat it as the common Reveal components layer for now.

Timed video captions use the shared script:

```text
assets/reveal/neutrinohit-timed-captions.js
```

For quizzes, the reusable classes are `.quiz-slide`, `.quiz-prompt`,
`.quiz-options`, `.quiz-option`, `.quiz-option.correct`, `.quiz-option.wrong`,
and `.quiz-note`. Lecture-specific colors and sizes can be overridden through
CSS variables such as `--nh-quiz-border`, `--nh-quiz-correct`,
`--nh-quiz-option-size`, and `--nh-quiz-columns`.

Prefer Quarto fenced divs for ordinary quiz cards:

```markdown
::: {.quiz-slide}
::: {.quiz-prompt}
Question text
:::

::: {.quiz-options}

::: {.quiz-option}
**A.** First answer
:::

::: {.quiz-option .correct}
**B.** Correct answer
:::

::: {.quiz-option .wrong}
**C.** Wrong answer
:::

:::
:::
```

For media, prefer the shared classes before adding lecture-specific CSS:

- `.slide-video` and `.slide-media` for ordinary centered video/image elements.
- `.media-width-sm`, `.media-width-md`, `.media-width-lg`,
  `.media-width-full` for width presets.
- `.media-height-sm`, `.media-height-md`, `.media-height-lg`,
  `.media-height-xl` for max-height presets.
- `.media-frame` and `.media-frame.contain` for framed split-slide media.
- `.media-figure` for an image with a caption.
- `.media-center-section` and `.media-center-slide` for a hidden-title centered
  figure/video slide.
- `.full-slide-video-section` and `.full-slide-video` for a full-frame video
  slide.
- `.timed-video`, `.timed-video-caption`, `.timed-video-overlay`, and
  `.timed-video-cues` for video captions synchronized to playback.

Use CSS variables such as `--media-max-height`, `--media-width`,
`--media-bg`, `--media-radius`, `--media-shadow`, and
`--media-caption-size` for one-off sizing or color adjustments. If a slide only
needs an image with a caption, write it as a Quarto figure or a small fenced
div using these media classes, not as a bespoke HTML component.

Example:

```markdown
::: {.media-center-slide}
::: {.media-figure style="--media-max-height: 560px;"}
![Alt text](assets/figures/example.png)

::: {.media-caption}
Source or short caption
:::
:::
:::
```

For timed captions, include the shared script and write cues as hidden list
items:

```markdown
::: {.timed-video .has-overlay data-timed-video=""}
<video class="slide-video media-width-full media-height-xl" data-autoplay loop muted playsinline controls>
  <source src="assets/demo.mp4" type="video/mp4">
</video>

::: {.timed-video-caption data-caption-display="" aria-live="polite"}
<span data-caption-text></span>
:::

<ol class="timed-video-cues" data-caption-cues aria-hidden="true" hidden>
  <li data-start="0" data-end="2">First caption.</li>
  <li data-start="2" data-end="5">Second caption.</li>
</ol>
:::
```

It also provides reusable slide utility classes, including `.marginnote`
for yellow sticky-note annotations. Use it with Quarto RevealJS absolute
positioning:

```markdown
::: {.marginnote .absolute top=190 left=1160 width=330}
<span class="note-title">Key point</span>
Short explanation.
:::
```

The default sticky-note sizes are:

```css
--note-font-size: 0.68em;
--note-math-font-size: 1.04em;
```

Override them once per lecture in that lecture's CSS:

```css
.reveal {
  --note-font-size: 0.72em;
  --note-title-font-size: 1.1em;
  --note-math-font-size: 1.08em;
}
```

The same variables can be set on a slide heading, where they are inherited by
all notes on that slide:

```markdown
## Slide Title {style="--note-font-size: 0.72em; --note-math-font-size: 1.08em;"}
```

It can also be overridden on one note:

```markdown
::: {.marginnote style="--note-font-size: 0.74em;"}
Short explanation.
:::
```

`data-external="1"` is intentional: presentations with `embed-resources: true`
must keep loading the shared local script instead of embedding a stale copy into
each HTML file.

## Tabs

Every `::: {.panel-tabset}` gets one look from `neutrinohit-reveal.scss`
(modelled on lecture 03 of the neutrino course): labels at 0.78em, weight 720,
padding 0.36rem × 0.9rem, gap 0.16rem; inactive labels a dimmed link colour,
the active one in the link colour on a light tint inside a frame of the code
border colour; 0.5rem between the bar and the panel. The rules cover the
Reveal markup (`ul.panel-tabset-tabby` with links) and hand-written
`.nav-tabs`/`.nav-link`.

A row of six or more tabs takes the compact modifier (0.64em, narrower side
padding), which keeps seven typical Russian labels on one line at 1600 × 1000:

```markdown
::: {.panel-tabset .nh-tabs-compact}
```

`.nh-story-tabs` keeps the text of the panels at the slide size (Quarto copies
the tabset classes onto the inner `.tab-content`):

```markdown
::: {.panel-tabset .nh-story-tabs}
```

A lecture styles only its panels (`.tab-content`, `.tab-pane`), not the bar.
Older lectures still restyle the bar in their own CSS; drop those rules when
the lecture is next edited.
