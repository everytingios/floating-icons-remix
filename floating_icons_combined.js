// floating_icons.js
// @param: slider | homeOn | Home On/Off | 1.0 | 0.0-1.0
// @param: slider | floatY | Home Up/Down | 12.0 | 0.0-30.0
// @param: slider | floatX | Home L/R | 5.0 | 0.0-20.0
// @param: slider | floatRot | Home Tilt | 0.035 | 0.0-0.1
// @param: slider | minScale | Home Pulse | 0.98 | 0.8-1.0
// @param: slider | speed | Home Speed | 1.0 | 0.25-3.0
// @param: slider | dockOn | Dock On/Off | 1.0 | 0.0-1.0
// @param: slider | dockFloatY | Dock Up/Down | 4.0 | 0.0-20.0
// @param: slider | dockFloatX | Dock L/R | 0.0 | 0.0-10.0
// @param: slider | dockRot | Dock Tilt | 0.02 | 0.0-0.1
// @param: slider | dockScale | Dock Pulse | 0.98 | 0.8-1.0
// @param: slider | dockSpeed | Dock Speed | 1.0 | 0.25-3.0
//
// SLIDER GUIDE
// Home On/Off and Dock On/Off : 1 = moving, 0 = still.
// Up/Down      : how far it drifts up and down. 0 = off.
// Left/Right   : how far it drifts side to side (L/R on the dock). 0 = off.
// Tilt         : how far it tilts each way (radians). 0.035 is about 2 degrees. 0 = off.
// Pulse        : smallest size during the pulse (lower = stronger). 1.0 = off.
// Speed        : 1.0 = normal, 2.0 = twice as fast, 0.5 = half speed.
//
// Root-served Cyanide RepoTweak. iOS 26+ rootFolderView paths plus legacy fallbacks.

(function () {
    "use strict";

    var TAG = "[Floating Icons] ";

    function say(text) {
        try {
            if (typeof log === "function") log(TAG + text);
            else if (typeof console !== "undefined") console.log(TAG + text);
        } catch (_) {}
    }

    // ---------- Objective-C bridge helpers ----------
    function exists(v) {
        return !(v === null || v === undefined || v === 0 || v === "" || v === "0" || v === "0x0");
    }
    function cls(name) {
        try { return r_class(name); } catch (_) { return 0; }
    }
    function ns(text) {
        try { return r_nsstr(String(text)); } catch (_) { return 0; }
    }
    function send(obj, sel, a1, a2) {
        if (!exists(obj)) return 0;
        try { return r_msg2(obj, sel, a1 || 0, a2 || 0, 0, 0); } catch (_) { return 0; }
    }
    function sendMain(obj, sel, a1, a2) {
        if (!exists(obj)) return 0;
        try { return r_msg2_main(obj, sel, a1 || 0, a2 || 0, 0, 0); } catch (_) { return 0; }
    }
    function responds(obj, sel) {
        if (!exists(obj)) return false;
        if (typeof r_responds !== "function") return true;
        try {
            var r = r_responds(obj, sel);
            return typeof r === "boolean" ? r : exists(r);
        } catch (_) { return false; }
    }
    // Calls a getter only if the object supports it.
    function get(obj, sel, onMain) {
        if (!responds(obj, sel)) return 0;
        return onMain ? sendMain(obj, sel) : send(obj, sel);
    }

    // ---------- Slider values ----------
    function setting(value, lo, hi, fallback) {
        var n = Number(value === undefined ? fallback : value);
        if (!isFinite(n)) n = fallback;
        return Math.min(hi, Math.max(lo, n));
    }

    var moveY = setting(typeof floatY !== "undefined" ? floatY : undefined, 0, 30, 12);
    var moveX = setting(typeof floatX !== "undefined" ? floatX : undefined, 0, 20, 5);
    var tilt = setting(typeof floatRot !== "undefined" ? floatRot : undefined, 0, 0.1, 0.035);
    var scale = setting(typeof minScale !== "undefined" ? minScale : undefined, 0.8, 1, 0.98);

    var rate = setting(typeof speed !== "undefined" ? speed : undefined, 0.25, 3, 1);
    var dockRate = setting(typeof dockSpeed !== "undefined" ? dockSpeed : undefined, 0.25, 3, 1);
    var power = setting(typeof intensity !== "undefined" ? intensity : undefined, 0, 2, 1);
    var dockY = setting(typeof dockFloatY !== "undefined" ? dockFloatY : undefined, 0, 20, 4);
    var dockX = setting(typeof dockFloatX !== "undefined" ? dockFloatX : undefined, 0, 10, 0);
    var dockTilt = setting(typeof dockRot !== "undefined" ? dockRot : undefined, 0, 0.1, 0.02);
    var dockSize = setting(typeof dockScale !== "undefined" ? dockScale : undefined, 0.8, 1, 0.98);

    // ---------- Animations ----------
    function num(value) {
        return send(cls("NSDecimalNumber"), "decimalNumberWithString:", ns(value));
    }

    function makeAnimation(keyPath, from, to, seconds) {
        var a = send(cls("CABasicAnimation"), "animationWithKeyPath:", ns(keyPath));
        send(a, "setFromValue:", num(from));
        send(a, "setToValue:", num(to));
        send(a, "setValue:forKey:", num(seconds), ns("duration"));
        send(a, "setValue:forKey:", num(99999), ns("repeatCount"));
        send(a, "setAutoreverses:", 1);
        send(a, "setRemovedOnCompletion:", 0);
        send(a, "setTimingFunction:",
             send(cls("CAMediaTimingFunction"), "functionWithName:", ns("easeInEaseOut")));
        return a;
    }

    var KEYS = ["FloatY", "FloatX", "FloatRot", "FloatScale"];

    // Builds one set of animations. An amount of 0 gives an empty set (no motion).
    // Different durations keep the motions out of sync, so it looks more natural.
    function makeSet(y, x, rot, size, pace) {
        var set = [];
        function add(key, path, from, to, seconds) {
            if (from !== to) set.push([key, makeAnimation(path, from, to, seconds / pace)]);
        }
        add("FloatY", "transform.translation.y", -y * power, y * power, 3.7);
        add("FloatX", "transform.translation.x", -x * power, x * power, 4.3);
        add("FloatRot", "transform.rotation.z", -rot * power, rot * power, 2.9);
        add("FloatScale", "transform.scale", 1 - (1 - size) * power, 1, 5.1);
        return set;
    }

    var homeSwitch = setting(typeof homeOn !== "undefined" ? homeOn : undefined, 0, 1, 1);
    var dockSwitch = setting(typeof dockOn !== "undefined" ? dockOn : undefined, 0, 1, 1);
    var homeSet = homeSwitch < 0.5 ? [] : makeSet(moveY, moveX, tilt, scale, rate);
    var dockSet = dockSwitch < 0.5 ? [] : makeSet(dockY, dockX, dockTilt, dockSize, dockRate);

    // ---------- Find the dock and home screen views ----------
    var manager = send(send(cls("SBIconController"), "sharedInstance"), "iconManager");
    var rootController = get(manager, "rootFolderController", false);
    var rootView = get(rootController, "rootFolderView", true) ||
                   get(rootController, "rootFolderViewIfLoaded", true) ||
                   get(rootController, "folderView", true);
    var folderView = get(rootController, "folderView", true);

    var targets = [];
    var seen = {};
    function addTarget(view, label, isDock) {
        if (!exists(view) || seen[String(view)]) return;
        seen[String(view)] = true;
        targets.push({ view: view, label: label, isDock: !!isDock });
    }

    addTarget(get(manager, "dockListView", false), "dock", true);
    addTarget(get(rootView, "dockListView", true), "root dock", true);
    addTarget(get(rootView, "scrollView", true), "home pages");
    addTarget(get(folderView, "scrollView", true), "folder pages");

    // ---------- Apply ----------
    var updated = 0;
    targets.forEach(function (target) {
        var layer = sendMain(target.view, "layer");
        if (!exists(layer)) return;
        // Always clear old motion first, so turning a setting off takes effect.
        KEYS.forEach(function (key) {
            sendMain(layer, "removeAnimationForKey:", ns(key));
        });
        var set = target.isDock ? dockSet : homeSet;
        set.forEach(function (entry) {
            sendMain(layer, "addAnimation:forKey:", entry[1], ns(entry[0]));
        });
        updated++;
        say((set.length ? "Animated " : "Stopped ") + target.label + ".");
    });

    say("--- Slider guide ---");
    say("Home Up/Down: How far home icons float up and down.");
    say("Home L/R: How far home icons drift side to side.");
    say("Home Tilt: How far home icons tilt.");
    say("Home Pulse: Home pulse size. Lower = stronger.");
    say("Home Speed: Home speed. Higher = faster.");
    say("Dock Up/Down: How far the dock floats up and down.");
    say("Dock L/R: How far the dock drifts side to side.");
    say("Dock Tilt: How far the dock tilts.");
    say("Dock Pulse: Dock pulse size. Lower = stronger.");
    say("Dock Speed: Dock speed. Higher = faster.");
    say(updated ? "SUCCESS: updated " + updated + " layer(s)." : "ERROR: no icon layers found.");
})();
