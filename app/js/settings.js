// The form for a server: its address, a second address for the same server (such as its Tailscale address) and
// which of them to use, with what this TV can do beside it. Saving checks that a StreamISO server answers there.
(function (S) {
  "use strict";

  var editing = null;  // the server being changed, or null for a new one
  var choice = "auto";
  var message;

  function input(id) { return S.$(id); }

  function diagnostics() {
    var mode = S.stream.mode();
    var rows = [
      ["diag.version", S.version],
      ["diag.engine", navigator.userAgent],
      ["diag.webrtc", S.t(mode === "none" ? "diag.webrtcNo" : "diag.webrtcYes")],
      ["diag.route", S.t(mode === "iframe" ? "diag.iframe" : "diag.none")],
      ["diag.address", S.tv.localAddress() || S.t("diag.unknown")],
      ["diag.server", S.api.server() || S.t("diag.noServer")]
    ];
    var labels = rows.map(function (r) { return S.t(r[0]); });
    var width = Math.max.apply(null, labels.map(function (l) { return l.length; })) + 2;
    return rows.map(function (r, i) { return labels[i] + new Array(width - labels[i].length + 1).join(" ") + r[1]; }).join("\n");
  }

  function showChoices() {
    S.$("settings-choice").textContent = S.t("set.use", { choice: S.t("choice." + choice) });
    S.$("settings-diag").textContent = diagnostics();
  }

  // Automatic, the address, the second address (only offered once one is typed).
  function nextServerChoice() {
    var list = input("server2-input").value.trim() ? S.api.choices : ["auto", "first"];
    choice = list[(list.indexOf(choice) + 1) % list.length];
    showChoices();
  }

  function fail(text) {
    message.className = "message";
    message.textContent = text;
  }

  // Checks that a StreamISO server answers at the addresses that will be used, then saves it. With Automatic,
  // one of the two answering is enough.
  function save() {
    var first = S.api.normalize(input("server-input").value);
    var secondText = input("server2-input").value.trim();
    var second = secondText ? S.api.normalize(secondText) : "";
    if (!first) return fail(S.t("set.badAddress"));
    if (secondText && !second) return fail(S.t("set.badSecond"));
    if (choice === "second" && !second) choice = "auto";
    var list = choice === "first" || !second ? [first] : choice === "second" ? [second] : [first, second];
    message.className = "message ok";
    message.textContent = S.t("set.connecting", { list: list.join(S.t("set.or")) });
    var server = { first: first, second: second, choice: choice };
    S.api.probe(server).then(function (r) {
      message.textContent = "";
      server.id = r.data.id || first;
      server.name = r.data.name;
      if (editing) {
        server.previousId = editing.id;
        // Another server at the same address: the old login is not its login.
        server.dropLogin = server.id !== editing.id;
      }
      var saved = S.api.save(server, r.at);
      S.app.connect(saved);
    }, function (err) {
      if (err.kind === "network") fail(list.map(function (at) { return S.t("set.noAnswer", { server: at }); }).join("\n"));
      else if (err.code === "not_streamiso") fail(S.t("set.notStreamiso", { server: err.at || first }));
      else fail(S.t("set.error", { error: S.errorText(err) }));
    });
  }

  S.settings = {
    init: function () {
      message = S.$("settings-message");
      S.fields.init(S.$("settings"), showChoices);
      S.$("settings").addEventListener("click", function (e) {
        var act = e.target.closest("[data-act]");
        if (!act) return;
        var name = act.getAttribute("data-act");
        if (name === "save") save();
        else if (name === "choice") nextServerChoice();
        else if (name === "cancel") S.settings.back();
      });
    },
    // server: the one to change, or nothing to add one.
    show: function (server) {
      editing = server || null;
      input("server-input").value = editing ? editing.first.replace(/^http:\/\//, "") : "";
      input("server2-input").value = editing ? editing.second.replace(/^http:\/\//, "") : "";
      choice = editing ? editing.choice : "auto";
      message.textContent = "";
      showChoices();
      S.$("settings-title").textContent = editing ? S.t("set.edit", { name: editing.name || "StreamISO" }) : S.t("set.add");
      S.show("settings");
      S.focus.setScope(S.$("settings"), editing ? S.$("settings-save") : S.$("server-field"));
    },
    back: function () { S.servers.show(); },
    handleKey: function (name) {
      if (name === "back") S.settings.back();
      else if (name === "enter") S.focus.activate();
      else if (name === "left" || name === "right" || name === "up" || name === "down") S.focus.move(name);
    }
  };
})(window.Streamiso);
