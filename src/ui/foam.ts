// The last tile on the cargo sheet is a pair of cut-paper waves. Slide
// the pieces past a low strip of foam between them, like the sea on stage.
export const waterline = `<defs>
    <symbol id="paper-wave" viewBox="372 248 124 124">
      <image href="./art/stock.webp" width="496" height="372"/>
    </symbol>
    <linearGradient id="foam-edge" x2="0" y2="1">
      <stop stop-color="#fff7e0"/>
      <stop offset=".55" stop-color="#f1e1c8"/>
      <stop offset="1" stop-color="#b7d9d2"/>
    </linearGradient>
    <linearGradient id="undertow" x2=".12" y2="1">
      <stop stop-color="#094858"/>
      <stop offset=".45" stop-color="#58aab0"/>
      <stop offset="1" stop-color="#0b6076"/>
    </linearGradient>
  </defs>
  <g class="ripples">
    <path fill="url(#undertow)" d="M-18-.5Q-14-2-9 0Q-4 1 2 0Q6 .3 10-1Q13-2 17-1Q12 1 8 2Q-6 5-18-.5"/>
    <path fill="url(#foam-edge)" d="M-16-.4Q-13-2.6-8.5-.4Q-5 .8-.4 .6Q-6 2-11 .3Q-13-.3-16-.4M-8 1.4Q-4 2 2 .1Q7-2 11-1Q9-1 7 .2C7.5 .9 6.7 1.1 6.2 .9Q5 .5 3 1.3Q-3 3.3-8 1.4"/>
    <g class="stern">
      <g transform="scale(-1 1)">
        <use href="#paper-wave" x="6" y="-6.4" width="11" height="11"/>
      </g>
    </g>
    <g class="bow">
      <use href="#paper-wave" x="3" y="-8.8" width="15.5" height="15.5"/>
    </g>
  </g>`
