// The form for a server: its address, with what this TV can do beside it. Saving checks that a StreamISO server
// answers there.
(function (S) {
  "use strict";

  var editing = null;  // the server being changed, or null for a new one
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

  function showDiagnostics() { S.$("settings-diag").textContent = diagnostics(); }

  function fail(text) {
    message.className = "message";
    message.textContent = text;
  }

  // Checks that a StreamISO server answers at the address, then saves it.
  function save() {
    var address = S.api.normalize(input("server-input").value);
    if (!address) return fail(S.t("set.badAddress"));
    message.className = "message ok";
    message.textContent = S.t("set.connecting", { server: address });
    var server = { address: address };
    S.api.probe(server).then(function (data) {
      message.textContent = "";
      server.id = data.id || address;
      server.name = data.name;
      if (editing) {
        server.previousId = editing.id;
        // Another server at the same address: the old login is not its login.
        server.dropLogin = server.id !== editing.id;
      }
      S.app.connect(S.api.save(server));
    }, function (err) {
      if (err.kind === "network") fail(S.t("set.noAnswer", { server: address }));
      else if (err.code === "not_streamiso") fail(S.t("set.notStreamiso", { server: address }));
      else fail(S.t("set.error", { error: S.errorText(err) }));
    });
  }

  S.settings = {
    init: function () {
      message = S.$("settings-message");
      S.fields.init(S.$("settings"), showDiagnostics);
      S.$("settings").addEventListener("click", function (e) {
        var act = e.target.closest("[data-act]");
        if (!act) return;
        var name = act.getAttribute("data-act");
        if (name === "save") save();
        else if (name === "cancel") S.settings.back();
      });
    },
    // server: the one to change, or nothing to add one.
    show: function (server) {
      editing = server || null;
      input("server-input").value = editing ? editing.address.replace(/^http:\/\//, "") : "";
      message.textContent = "";
      showDiagnostics();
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
