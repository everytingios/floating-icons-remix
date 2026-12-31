// badge_pop.js
// @param: slider | badgeOn | Badge Pop On/Off | 1.0 | 0.0-1.0
// @param: slider | startColor | Start Color | 7.0 | 1.0-9.0
// @param: slider | endColor | End Color | 6.0 | 1.0-9.0
//
// COLORS: 1 Red, 2 Orange, 3 Yellow, 4 Green, 5 Teal,
//         6 Blue, 7 Purple, 8 Pink, 9 Black
// Same number on both sliders = solid color.

(function () {
    "use strict";
    var NAME = "badgepop";
    var COLORS = ["systemRedColor", "systemOrangeColor", "systemYellowColor",
        "systemGreenColor", "systemTealColor", "systemBlueColor",
        "systemPurpleColor", "systemPinkColor", "blackColor"];

    function say(t) { try { log("[Badge Pop] " + t); } catch (_) {} }
    function exists(v) {
        return !(v === null || v === undefined || v === 0 || v === "" || v === "0" || v === "0x0");
    }
    function cls(n) { try { return r_class(n); } catch (_) { return 0; } }
    function ns(t) { try { return r_nsstr(String(t)); } catch (_) { return 0; } }
    function send(o, sel, a, b) {
        if (!exists(o)) return 0;
        try { return r_msg2_main(o, sel, a || 0, b || 0, 0, 0); } catch (_) { return 0; }
    }
    function yes(v) { return (Number(v) & 1) === 1; }
    function count(a) { return Number(send(a, "count")) || 0; }
    function item(a, i) { return send(a, "objectAtIndex:", i); }
    function num(v) { return send(cls("NSDecimalNumber"), "decimalNumberWithString:", ns(v)); }

    function pick(value, fallback) {
        var n = Math.round(Number(value === undefined ? fallback : value));
        return Math.min(9, Math.max(1, n || fallback));
    }
    var enabled = Number(typeof badgeOn !== "undefined" ? badgeOn : 1) >= 0.5;
    var first = pick(typeof startColor !== "undefined" ? startColor : undefined, 7);
    var last = pick(typeof endColor !== "undefined" ? endColor : undefined, 6);

    function cgColor(n) {
        return send(send(cls("UIColor"), COLORS[n - 1]), "CGColor");
    }

    var badgeClass = cls("SBIconBadgeView");
    var backClass = cls("SBDarkeningImageView");

    function background(badge) {
        var subs = send(badge, "subviews");
        for (var i = 0; i < count(subs); i++) {
            if (yes(send(item(subs, i), "isKindOfClass:", backClass))) return item(subs, i);
        }
        return 0;
    }

    function paint(view) {
        var layer = send(view, "layer");
        if (!exists(layer)) return false;

        // Remove the old gradient first.
        var subs = send(layer, "sublayers");
        for (var i = count(subs) - 1; i >= 0; i--) {
            var old = item(subs, i);
            if (yes(send(send(old, "name"), "isEqualToString:", ns(NAME)))) {
                send(old, "removeFromSuperlayer");
            }
        }
        if (!enabled) return true;

        var colors = send(cls("NSMutableArray"), "array");
        send(colors, "addObject:", cgColor(first));
        send(colors, "addObject:", cgColor(last));

        var g = send(cls("CAGradientLayer"), "layer");
        send(g, "setName:", ns(NAME));
        send(g, "setColors:", colors);
        send(g, "setValue:forKey:", send(layer, "valueForKey:", ns("bounds")), ns("frame"));
        send(g, "setValue:forKey:", num(12), ns("cornerRadius"));
        send(layer, "insertSublayer:atIndex:", g, 0);
        return true;
    }

    var painted = 0, visited = 0;
    function walk(view) {
        if (!exists(view) || visited++ > 4000) return;
        if (yes(send(view, "isKindOfClass:", badgeClass))) {
            var back = background(view);
            if (exists(back) && paint(back)) painted++;
            return;
        }
        var subs = send(view, "subviews");
        for (var i = 0; i < count(subs); i++) walk(item(subs, i));
    }

    var windows = send(send(cls("UIApplication"), "sharedApplication"), "windows");
    for (var w = 0; w < count(windows); w++) walk(item(windows, w));

    say("Checked " + visited + " views, updated " + painted + " badge(s).");
})();
