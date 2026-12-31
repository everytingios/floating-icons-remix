(() => {
  const UIColor = cls("UIColor");
  const UIView = cls("UIView");
  if (!UIColor || !UIView || !cls("SBIconBadgeView")) return;

  // Edit your colors here (hex, no #). Keep the list in the package prefs matching.
  const COLORS = {
    Purple: "7B2FF7", Gold: "B8860B", Blue: "1565FF",
    Green: "0A8F4E", Pink: "D6337F", Black: "111111",
  };

  let on = true;
  let painted = []; // { host, layer }

  function currentColor() {
    const hex = COLORS[String(pref("color"))] ?? COLORS.Purple;
    const n = parseInt(hex, 16);
    return UIColor.colorWithRed_green_blue_alpha_(
      (n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, 1);
  }
  let color = currentColor();

  function get(obj, key) {
    try { return obj.valueForKey_(key); } catch { return null; }
  }

  function background(badge) {
    return get(badge, "backgroundView") ??
      badge.subviews().find(v => String(v.class()) === "SBDarkeningImageView");
  }

  // Cover the badge background with a colored circle/pill, keeping the number on top.
  function paint(badge, host, old) {
    const parent = host.isKindOfClass_("UIVisualEffectView") ? host.contentView() : host;
    const [, , w, h] = parent.bounds();
    if (w <= 0 || h <= 0) return null;

    let layer = old?.layer;
    if (!layer) {
      layer = UIView.alloc().initWithFrame_(parent.bounds());
      layer.setUserInteractionEnabled_(false);
      layer.setAutoresizingMask_(18);
      whenGone(layer, "removeFromSuperview", 0);
    }
    layer.setFrame_(parent.bounds());
    layer.layer().setCornerRadius_(Math.min(w, h) / 2);
    layer.setBackgroundColor_(color);

    if (!layer.superview()?.isEqual_(parent)) {
      let text = get(badge, "textView");
      while (text && !text.superview()?.isEqual_(parent)) text = text.superview();
      if (text) parent.insertSubview_belowSubview_(layer, text);
      else parent.addSubview_(layer);
    }
    return { host, layer };
  }

  function refresh() {
    const left = painted;
    painted = [];
    if (on) {
      for (const badge of views("SBIconBadgeView")) {
        if (badge.isHidden()) continue;
        const host = background(badge);
        if (!host || host.isEqual_(badge)) continue;
        const i = left.findIndex(p => host.isEqual_(p.host));
        const old = i < 0 ? null : left.splice(i, 1)[0];
        const next = paint(badge, host, old);
        if (next) painted.push(next);
        else old?.layer.removeFromSuperview();
      }
    }
    for (const p of left) p.layer.removeFromSuperview();
  }

  function apply() {
    color = currentColor();
    refresh();
  }

  let stop = every(3, refresh);
  onPrefs(apply);
  onSwitch(state => {
    on = state;
    apply();
    if (on && !stop) stop = every(3, refresh);
    if (!on && stop) { stop(); stop = null; }
  });
  apply();
})();
