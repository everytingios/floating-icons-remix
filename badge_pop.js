// badge_pop.js
// @param: color | startColor | Start Color | #7B2FF7
// @param: color | endColor | End Color | #1565FF
// Experimental test for Cyanide QuickLoader. Recolors the notification badges that are loaded now.

(function () {
    "use strict";

    var TAG = "[Badge Pop] ";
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

    function colorFromHex(input, fallback) {
        var hex = String(input || "").trim().replace("#", "");
        if (!/^[0-9a-fA-F]{6}$/.test(hex)) hex = fallback;
        var parts = [0, 2, 4].map(function (i) { return parseInt(hex.substr(i, 2), 16) / 255; });
        var ci = msg(cls("CIColor"), "colorWithString:", ns(parts.join(" ") + " 1.0"));
        return msg(cls("UIColor"), "colorWithCIColor:", ci);
    }

    var color = colorFromHex(typeof startColor !== "undefined" ? startColor : "", "7B2FF7");
    var color2 = colorFromHex(typeof endColor !== "undefined" ? endColor : "", "1565FF");
    var NAME = "badgepop";

    // A gradient layer needs CGColors. A temporary view's layer converts them.
    var holders = [];
    function cgColor(uiColor) {
        var view = main(main(cls("UIView"), "alloc"), "init");
        main(view, "setBackgroundColor:", uiColor);
        holders.push(view);
        return main(main(view, "layer"), "backgroundColor");
    }
    var startCG = cgColor(color);
    var endCG = cgColor(color2);
    var gradients = 0;

    function addGradient(background) {
        var layer = main(background, "layer");
        if (!ok(layer) || !ok(startCG) || !ok(endCG)) return;
        // Remove the gradient from an earlier run.
        var subs = main(layer, "sublayers");
        for (var i = (Number(main(subs, "count")) || 0) - 1; i >= 0; i--) {
            var old = main(subs, "objectAtIndex:", i);
            if (Number(main(main(old, "name"), "isEqualToString:", ns(NAME))) & 1) {
                main(old, "removeFromSuperlayer");
            }
        }
        var list = main(cls("NSMutableArray"), "array");
        main(list, "addObject:", startCG);
        main(list, "addObject:", endCG);
        var g = main(cls("CAGradientLayer"), "layer");
        main(g, "setName:", ns(NAME));
        main(g, "setColors:", list);
        // Copy the badge's size, and round the corners.
        main(g, "setValue:forKey:", main(layer, "valueForKey:", ns("bounds")), ns("frame"));
        main(g, "setValue:forKey:", main(cls("NSDecimalNumber"), "decimalNumberWithString:", ns("13")), ns("cornerRadius"));
        // Index 0 keeps it behind the number.
        main(layer, "insertSublayer:atIndex:", g, 0);
        gradients++;
    }
    var badgeClass = cls("SBIconBadgeView");
    var imageClass = cls("UIImageView");
    if (!ok(color) || !ok(badgeClass)) {
        say("ERROR: could not create the color or find the badge class.");
        return;
    }

    function paint(badge) {
        // The badge background is expected to be the first subview.
        var background = children(badge)[0];
        if (!ok(background)) return false;
        var image = ok(main(background, "isKindOfClass:", imageClass)) ? main(background, "image") : 0;
        if (ok(image)) {
            // 2 = template image, so it takes the tint color and keeps its shape.
            main(background, "setImage:", main(image, "imageWithRenderingMode:", 2));
            main(background, "setTintColor:", color);
        } else {
            main(background, "setBackgroundColor:", color);
        }
        addGradient(background);
        return true;
    }

    // Debug: describe the first 8 badges (the App Library is searched first).
    function yn(v) { return (Number(v) & 1) ? "yes" : "no"; }
    function inspect(badge, n) {
        var parts = children(badge).map(function (child, i) {
            var isImage = Number(main(child, "isKindOfClass:", imageClass)) & 1;
            return i + ":" + (isImage ? (ok(main(child, "image")) ? "image" : "emptyImage") : "view") +
                (Number(main(child, "isHidden")) & 1 ? "(hidden)" : "");
        });
        say("DEBUG badge " + n + " onScreen=" + (ok(main(badge, "window")) ? "yes" : "no") +
            " hidden=" + yn(main(badge, "isHidden")) + " parts=" + parts.join(", "));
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
                if (found <= 8) inspect(view, found);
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
    say("Total: checked " + checked + " views, found " + found + " badges, recolored " + painted + ", gradients " + gradients + ".");
    holders.forEach(function (v) { main(v, "release"); });
})();
