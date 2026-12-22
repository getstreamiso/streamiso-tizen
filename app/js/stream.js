// Shows the WebRTC stream: the player's stream page in an iframe, the route StreamISO's docs/API.md describes.
//   open(url, mount, events) -> { step(), unlock(), close() }
//   events: onReady(), onAudio(ok), onKey(action), onLost(reason) (not called: the page reconnects by itself)
//
// The page is plain ES5 and makes the WebRTC connection itself (and makes it again if it drops), so it runs on
// Chromium M69, the engine of 2020 TVs. The app only needs an engine with WebRTC.
(function (S) {
  "use strict";

  function openIframe(url, mount, events) {
    var frame = document.createElement("iframe");
    var step = "loading the stream page";
    frame.tabIndex = -1;
    frame.setAttribute("allow", "autoplay");
    frame.src = url;
    frame.addEventListener("load", function () {
      if (step === "loading the stream page") step = "waiting for the first picture";
    });
    function onMessage(e) {
      var data = e.data;
      if (e.source !== frame.contentWindow || !data || data.streamiso !== true) return;
      if (data.type === "video-ready") { step = "playing"; events.onReady(); }
      else if (data.type === "audio-state") events.onAudio(!!data.ok);
      // A key that reached the page while it held the focus, before the app took the focus back.
      else if (data.type === "key" && typeof data.action === "string") events.onKey(data.action);
    }
    window.addEventListener("message", onMessage);
    mount.appendChild(frame);
    return {
      step: function () { return step; },
      unlock: function () {
        if (frame.contentWindow) frame.contentWindow.postMessage({ streamiso: true, type: "start" }, "*");
      },
      close: function () {
        window.removeEventListener("message", onMessage);
        frame.src = "about:blank";
        if (frame.parentNode) frame.parentNode.removeChild(frame);
      }
    };
  }

  S.stream = {
    mode: function () {
      return typeof window.RTCPeerConnection === "function" ? "iframe" : "none";
    },
    open: openIframe
  };
})(window.Streamiso);
