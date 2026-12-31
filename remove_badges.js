// remove_badges.js
// @param: slider | hideBadges | Hide Badges (1 on, 0 off) | 1.0 | 0.0-1.0
// Hides the notification badges that are loaded now. Set to 0 and run to show them again.

(function () {
    "use strict";

    var TAG = "[Remove Badges] ";
    var MAX_VIEWS = 8000; // safety limit for the search

    function say(t) { try { log(TAG + t); } catch (_) {} }
    function ok(v) { return !(v === null || v === undefined || v === 0 || v === false || v === "" || v === "0" || v === "0x0"); }
    function cls(n) { try { return r_class(n); } catch (_) { return 0; } }
    function ns(s) { try { return r_nsstr(String(s)); } catch (_) { return 0; } }
    function msg(o, s, a, b) {
        if (!ok(o)) return 0;
        try { return r_msg2(o, s, a || 0, b || 0, 0, 0); } catch (_) { return 0; }
    }
    function main(o, s, a, b) {
        if (!ok(o)) return 0;
        try { return r_msg2_main(o, s, a || 0, b || 0, 0, 0); } catch (_) { return 0; }
    }
    function responds(o, s) {
        if (!ok(o)) return false;
        try { return typeof r_responds === "function" ? ok(r_responds(o, s)) : true; } catch (_) { return false; }
    }
    function get(o, s) { return responds(o, s) ? main(o, s) : 0; }
    function children(view) {
        var list = main(view, "subviews");
        var count = Math.min(Number(main(list, "count")) || 0, 500);
        var out = [];
        for (var i = 0; i < count; i++) out.push(main(list, "objectAtIndex:", i));
        return out;
    }

    var hide = Number(typeof hideBadges !== "undefined" ? hideBadges : 1) >= 0.5;
    var badgeClass = cls("SBIconBadgeView");
    if (!ok(badgeClass)) {
        say("ERROR: could not find the badge class.");
        return;
    }

    // Opacity leaves SpringBoard's own hidden state alone, so turning this off is safe.
    var amount = main(cls("NSDecimalNumber"), "decimalNumberWithString:", ns(hide ? "0" : "1"));
    function paint(badge) {
        var layer = main(badge, "layer");
        if (!ok(layer)) return false;
        main(layer, "setValue:forKey:", amount, ns("opacity"));
        return true;
    }

    var manager = msg(msg(cls("SBIconController"), "sharedInstance"), "iconManager");
    var controller = responds(manager, "rootFolderController") ? msg(manager, "rootFolderController") : 0;
    var rootView = get(controller, "rootFolderView") || get(controller, "folderView");
    var dock = responds(manager, "dockListView") ? msg(manager, "dockListView") : 0;

    // Start from every place badges might be: all windows, the root view and the dock.
    // The App Library has its own view controller, so search it first.
    var libraryController = get(controller, "trailingCustomViewController");
    var library = get(libraryController, "view");
    var libraryView = get(rootView, "trailingCustomView");
    say(ok(library) || ok(libraryView) ? "Found the App Library." : "App Library view not found.");
    var queue = [get(rootView, "window"), rootView, dock];
    var app = msg(cls("UIApplication"), "sharedApplication");
    var windows = get(app, "windows");
    var total = Math.min(Number(main(windows, "count")) || 0, 30);
    for (var w = 0; w < total; w++) queue.push(main(windows, "objectAtIndex:", w));
    queue = queue.filter(ok);

    say("Searching for badges...");
    var seen = {}, found = 0, painted = 0, checked = 0;
    function search(roots) {
        var list = roots.filter(ok);
        for (var i = 0; i < list.length && checked < MAX_VIEWS; i++) {
            var view = list[i];
            if (seen[String(view)]) continue;
            seen[String(view)] = true;
            checked++;
            if (ok(main(view, "isKindOfClass:", badgeClass))) {
                found++;
                if (paint(view)) painted++;
                continue;
            }
            Array.prototype.push.apply(list, children(view).filter(ok));
        }
    }

    // App Library on its own first, so the Log shows what was found inside it.
    search([library, libraryView]);
    say("App Library: checked " + checked + " views, found " + found + " badges.");
    search(queue);

    if (checked >= MAX_VIEWS) say("Stopped at the view limit; some badges may be missed.");
    say("Total: checked " + checked + " views, found " + found + " badges, " + (hide ? "hid " : "restored ") + painted + ".");
})();
