// badge_pop.js
// @param: slider | badgeOn | Badge Pop On/Off | 1.0 | 0.0-1.0
// @param: color | startColor | Start Color | #7B2FF7
// @param: color | endColor | End Color | #1565FF
//
// Same color on both wheels = solid color.

(function () {
    "use strict";
    var NAME = "badgepop";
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

    var enabled = Number(typeof badgeOn !== "undefined" ? badgeOn : 1) >= 0.5;
    var first = typeof startColor !== "undefined" ? startColor : "#7B2FF7";
    var last = typeof endColor !== "undefined" ? endColor : "#1565FF";

    // Turns "#RRGGBB" from the color wheel into a CGColor.
    // A temporary view's layer does the UIColor to CGColor conversion.
    var holders = [];
    function cgColor(input, fallback) {
        var hex = String(input).trim().replace("#", "");
        if (!/^[0-9a-fA-F]{6}$/.test(hex)) hex = fallback;
        var parts = [0, 2, 4].map(function (i) {
            return parseInt(hex.substring(i, i + 2), 16) / 255;
        });
        var ci = send(cls("CIColor"), "colorWithString:", ns(parts.join(" ") + " 1"));
        var view = send(send(cls("UIView"), "alloc"), "init");
        send(view, "setBackgroundColor:", send(cls("UIColor"), "colorWithCIColor:", ci));
        holders.push(view);
        return send(send(view, "layer"), "backgroundColor");
    }
    var startCG = cgColor(first, "7B2FF7");
    var endCG = cgColor(last, "1565FF");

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
        if (!exists(startCG) || !exists(endCG)) return false;

        var colors = send(cls("NSMutableArray"), "array");
        send(colors, "addObject:", startCG);
        send(colors, "addObject:", endCG);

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

    holders.forEach(function (v) { send(v, "release"); });

    say("Checked " + visited + " views, updated " + painted + " badge(s).");
})();
