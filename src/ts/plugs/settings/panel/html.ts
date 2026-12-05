import { ARROW_NAV_DEFAULT_CONFIG } from "@t007/utils/hooks/vanilla";

export const TIPS_HTML = `
<div>
  <div style="text-align: center; margin-bottom: 25px;">
    <h2 style="margin: 0 0 10px 0; letter-spacing: -0.5px;">🎬 Welcome to TVP</h2>
    <p style="margin: 0; opacity: 0.9; line-height: 1.5;">
      You aren't just watching a video; you're sitting in the cockpit of the most advanced, performance-first media engine on the web. We are thrilled to have you here. 
      <br><b>Here is your official flight manual to unlock its full power:</b>
    </p>
  </div>
  <h3 style="margin-top: 0; margin-bottom: 10px; border-bottom: 1px solid currentColor; padding-bottom: 5px; opacity: 0.85;">🎛️ The Smart Canvas (Mouse & Touch)</h3>
  <ul style="padding-left: 20px; line-height: 1.6; margin-bottom: 25px;">
    <li><p><b>Hyper-speed on demand:</b> Click and hold the right side of the video screen or the play key (<b>Spacebar</b>) to fast-forward, left side or <b>Shift</b> + play key rewinds.</p></li>
    <li><p><b>Smart scrubbing:</b> Don't hunt for the tiny progress bar. Just scroll horizontally across the middle of the screen to scrub smoothly through time.</p></li>
    <li><p><b>Invisible sliders:</b> Scroll vertically on the <em>right edge</em> for Volume, and the <em>left edge</em> for Brightness.</p></li>
    <li><p><b>Precision taps:</b> Double-tap the edges to skip forward or backward. Double tap the center to toggle Fullscreen (or Play/Pause on mobile).</p></li>
  </ul>
  <h3 style="margin-top: 0; margin-bottom: 10px; border-bottom: 1px solid currentColor; padding-bottom: 5px; opacity: 0.85;">🏗️ Total UI Control</h3>
  <ul style="padding-left: 20px; line-height: 1.6; margin-bottom: 25px;">
    <li><p><b>Build your own player:</b> Don't like our layout? <b>Click and drag</b> almost "any" button on the control bars to physically rearrange the interface exactly how you want it.</p></li>
    <li><p><b>Draggable subtitles:</b> Subtitles blocking a crucial part of the scene? Just grab the text box and drag it anywhere else on the screen.</p></li>
    <li><p><b>The chameleon engine:</b> Head to settings and set your Brand/Theme colors to "Video Derived". TVP will actively analyze the video frames and extract dominant colors to paint the UI dynamically.</p></li>
    <li><p><b>Descriptive hints:</b> Hover over the controls to expose their tooltips and get more information about how to trigger each function.</p></li>
  </ul>
  <h3 style="margin-top: 0; margin-bottom: 10px; border-bottom: 1px solid currentColor; padding-bottom: 5px; opacity: 0.85;">⌨️ Keyboard Ninja Status</h3>
  <ul style="padding-left: 20px; line-height: 1.6; margin-bottom: 25px;">
    <li><p><b>The playback trinity (J, K, L):</b> Skip backward, Play/Pause, and Skip forward like a pro editor. Do the same with arrow keys, hold <b>Ctrl</b>, <b>Shift</b> or <b>Alt</b> to spice things up.</p></li>
    <li><p><b>Time travel:</b> Hit any number key to jump to that percentage of the video (e.g., hitting '5' jumps to the exact middle). <em>(Easter Egg: Undo or Redo with <b>Ctrl + Z</b> and <b>Ctrl + Y</b>)</em></p></li>
    <li><p><b>Frame-by-frame:</b> Paused the video? Use <b>,</b> (comma) and <b>.</b> (period) to step backward or forward one single frame at a time.</p></li>
    <li><p><b>Warp speed:</b> Use <b>&gt;</b> and <b>&lt;</b> to crank the playback speed up or down.</p></li>
  </ul>
  <h3 style="margin-top: 0; margin-bottom: 10px; border-bottom: 1px solid currentColor; padding-bottom: 5px; opacity: 0.85;">🔬 Advanced Window Tech</h3>
  <ul style="padding-left: 20px; line-height: 1.6; margin-bottom: 20px;">
    <li><p><b>The snapshot engine:</b> Click the Camera icon or press <b>s</b> to screenshot a high-res image of the exact frame. <em>(Easter Egg: Double-Click or press <b>Alt + s</b> to capture in pure Black &amp; White!)</em></p></li>
    <li><p><b>Ultra-readable time:</b> Click the time display or press <b>q</b> to toggle between elapsed time and remaining time. <em>(Easter Egg: Double-Click or press <b>z</b> to display the time in different formats!)</em></p></li>
    <li><p><b>Floating miniplayer:</b> Start playing a video and just scroll down the page. TVP will automatically detach into a draggable miniplayer so you never miss a second.</p></li>
    <li><p><b>Custom picture-in-picture:</b> We bypassed standard browser limits to give you a floating player that actually keeps all your custom UI controls intact.</p></li>
  </ul>
  <div style="text-align: center; margin-top: 30px; padding: 15px; border-radius: 8px; background: rgba(128, 128, 128, 0.1);">
    <p style="margin: 0 0 10px 0;"><b>Enjoy the player.</b> We're still in active development, but already miles ahead. Welcome to the bleeding edge.</p>
    <p style="margin: 0; opacity: 0.8;">🧪 <b>beta tester?</b> Find the Settings advanced menu to travel through linear time, or <a href="mailto:tobioketade007@gmail.com" style="color: inherit;">drop me an email</a> to collaborate!</p>
    </div>
  </div>
`;

export const FOCUS_SELECTOR = `:is([tabindex='0'], button, input:not([type='checkbox'], [type='radio'])):not(.tmg-media-smenu-back-btn, .tmg-media-range-container, ${ARROW_NAV_DEFAULT_CONFIG.disabledSelector})`;
