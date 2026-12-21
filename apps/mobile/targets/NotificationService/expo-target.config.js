/** @type {import('@bacons/apple-targets/app.plugin').Config} */
module.exports = {
  type: "notification-service",
  // The plugin defaults to 18.0, where devices on iOS 16.4–17 would never run
  // the extension and their receipts would go uncounted.
  deploymentTarget: "16.4",
  bundleIdentifier: ".NotificationService",
};
