# TO-responsive-inputs-01 · Reflow phone forms while typing

Accepted by Product and Engineering on December 5, 2026 for R2–R4.

Keeping panels at their initial viewport height can leave their actions behind the keyboard. The Companion and Prepare entry points request a layout viewport that shrinks with the keyboard in supporting browsers. Fields, labels and action rows reflow with available space. Forms retain their native controls, page zoom and draft state.

The board canvas keeps its proportions. Width and height constraints apply to the surrounding tools and panels. Revisit if physical-device testing reveals keyboard overlap on a browser with different viewport behavior. [Chrome viewport behavior](https://developer.chrome.com/blog/viewport-resize-behavior)
