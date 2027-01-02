// @jinsb
var on = true;
onSwitch(function (v) { on = v; });

hook("NCNotificationShortLookViewController", "viewDidAppear:",
  (self, orig, animated) => {
    orig(animated);
    if (!on) return;
    var req = self.notificationRequest();
    if (!req || String(req.sectionIdentifier()) !== "com.apple.MobileSMS") return;
    var a = cls("CABasicAnimation").animationWithKeyPath_("transform.scale");
    a.setFromValue_(2.5);
    a.setToValue_(1);
    a.setDuration_(0.35);
    self.view().layer().addAnimation_forKey_(a, "slam");
  });
