
/* Discord popup - shows when the site is opened (once per browser tab session). */
(function () {
  var INVITE = "https://discord.gg/MGEurKDmgP";
  var KEY = "discord_popup_seen";

  try {
    if (sessionStorage.getItem(KEY)) return;
  } catch (e) {}

  var css = `
.dp-overlay {
  position: fixed;
  inset: 0;
  z-index: 999999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(0, 0, 0, .78);
  backdrop-filter: blur(3px);
  -webkit-backdrop-filter: blur(3px);
  opacity: 0;
  animation: dpFade .25s ease forwards;
  font-family: Arial, Helvetica, sans-serif;
}

.dp-overlay.dp-out {
  animation: dpFadeOut .2s ease forwards;
}

.dp-overlay.dp-out .dp-card {
  animation: dpPopOut .2s ease forwards;
}

.dp-card {
  position: relative;
  width: min(400px, 100%);
  padding: 38px 28px 26px;
  text-align: center;
  color: #eee;
  background: #111;
  border: 1px solid #292929;
  border-top: 2px solid #b50020;
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 18px 55px rgba(0, 0, 0, .65);
  transform: translateY(15px);
  opacity: 0;
  animation: dpPop .3s ease .05s forwards;
}

.dp-card::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 1px;
  background: #e00028;
}

.dp-close {
  position: absolute;
  top: 12px;
  right: 13px;
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: #888;
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
  z-index: 3;
  transition: color .15s, background .15s;
}

.dp-close:hover {
  background: #252525;
  color: #fff;
}

.dp-logo {
  position: relative;
  z-index: 2;
  width: 66px;
  height: 66px;
  margin: 0 auto 20px;
  border-radius: 14px;
  background: #a90020;
  display: flex;
  align-items: center;
  justify-content: center;
  animation: dpBob 4s ease-in-out infinite;
}

.dp-logo svg {
  width: 36px;
  height: 36px;
  fill: #fff;
}

.dp-title,
.dp-sub,
.dp-btn,
.dp-skip {
  position: relative;
  z-index: 2;
  opacity: 0;
  animation: dpUp .35s ease forwards;
}

.dp-title {
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -.5px;
  animation-delay: .15s;
}

.dp-title span {
  color: #e00028;
  background: none;
  -webkit-background-clip: initial;
  background-clip: initial;
  animation: none;
}

.dp-sub {
  margin: 10px 0 24px;
  font-size: 14px;
  color: #999;
  line-height: 1.6;
  animation-delay: .22s;
}

.dp-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  padding: 13px 18px;
  border: 1px solid #c00024;
  border-radius: 7px;
  cursor: pointer;
  font-size: 15px;
  font-weight: 600;
  color: #fff;
  background: #b00021;
  position: relative;
  overflow: hidden;
  animation-delay: .3s;
  transition: background .18s, transform .18s;
  box-shadow: none;
}

.dp-btn:hover {
  background: #d00029;
  transform: translateY(-1px);
}

.dp-btn:active {
  transform: scale(.98);
}

.dp-btn svg {
  width: 19px;
  height: 19px;
  fill: #fff;
  position: relative;
  z-index: 1;
}

.dp-btn span {
  position: relative;
  z-index: 1;
}

.dp-btn .dp-arrow {
  transition: transform .18s;
}

.dp-btn:hover .dp-arrow {
  transform: translateX(3px);
}

.dp-skip {
  display: block;
  margin: 16px auto 0;
  background: none;
  border: none;
  color: #777;
  font-size: 12px;
  cursor: pointer;
  animation-delay: .35s;
  transition: color .15s;
}

.dp-skip:hover {
  color: #ccc;
}

@keyframes dpFade {
  to { opacity: 1; }
}

@keyframes dpFadeOut {
  to { opacity: 0; }
}

@keyframes dpPop {
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

@keyframes dpPopOut {
  to {
    transform: translateY(10px);
    opacity: 0;
  }
}

@keyframes dpUp {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes dpBob {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-3px); }
}

@media (prefers-reduced-motion: reduce) {
  .dp-overlay *,
  .dp-overlay {
    animation-duration: .01s !important;
    animation-iteration-count: 1 !important;
    animation-delay: 0s !important;
  }
}
`;

  var logo = '<svg viewBox="0 0 24 24"><path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z"/></svg>';

  function build() {
    var style = document.createElement("style");
    style.textContent = css;
    document.head.appendChild(style);

    var o = document.createElement("div");
    o.className = "dp-overlay";
    o.setAttribute("role", "dialog");
    o.setAttribute("aria-modal", "true");
    o.setAttribute("aria-label", "Join the Discord");

    o.innerHTML =
      '<div class="dp-card">' +
        '<button class="dp-close" aria-label="Close">&times;</button>' +
        '<div class="dp-logo">' + logo + '</div>' +
        '<div class="dp-title">Join the <span>Discord</span></div>' +
        '<div class="dp-sub">Hang out with the community, chat with the owner, get updates, leave reviews, and more.</div>' +
        '<button class="dp-btn">' +
          logo +
          '<span>Join the Discord</span>' +
          '<span class="dp-arrow">&rarr;</span>' +
        '</button>' +
        '<button class="dp-skip">Maybe later</button>' +
      '</div>';

    function close() {
      try {
        sessionStorage.setItem(KEY, "1");
      } catch (e) {}

      document.removeEventListener("keydown", onKey);
      o.classList.add("dp-out");

      setTimeout(function () {
        o.remove();
        style.remove();
      }, 300);
    }

    function onKey(e) {
      if (e.key === "Escape") close();
    }

    o.querySelector(".dp-btn").addEventListener("click", function () {
      window.open(INVITE, "_blank", "noopener");
      close();
    });

    o.querySelector(".dp-close").addEventListener("click", close);
    o.querySelector(".dp-skip").addEventListener("click", close);

    o.addEventListener("click", function (e) {
      if (e.target === o) close();
    });

    document.addEventListener("keydown", onKey);
    document.body.appendChild(o);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", build);
  } else {
    build();
  }
})();
