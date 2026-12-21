const { withXcodeProject } = require("expo/config-plugins");

const APPLICATION = '"com.apple.product-type.application"';

function findApplicationTarget(xcodeProject) {
  const targets = xcodeProject.pbxNativeTargetSection();
  const apps = Object.keys(targets).filter(
    (uuid) =>
      !uuid.endsWith("_comment") &&
      [APPLICATION, APPLICATION.slice(1, -1)].includes(targets[uuid].productType),
  );
  return apps.length === 1 ? apps[0] : undefined;
}

module.exports = function withPushNotificationsCapability(config) {
  return withXcodeProject(config, (config) => {
    const xcodeProject = config.modResults;
    const projectSection = xcodeProject.pbxProjectSection();
    const projectUuid = xcodeProject.getFirstProject().uuid;
    const targetUuid = findApplicationTarget(xcodeProject);

    if (!targetUuid || !projectSection[projectUuid]) {
      throw new Error(
        "[withPushNotificationsCapability] expected exactly one application target in the Xcode project",
      );
    }

    const attributes = projectSection[projectUuid].attributes;
    if (!attributes.TargetAttributes) {
      attributes.TargetAttributes = {};
    }
    if (!attributes.TargetAttributes[targetUuid]) {
      attributes.TargetAttributes[targetUuid] = {};
    }

    attributes.TargetAttributes[targetUuid].SystemCapabilities = {
      "com.apple.Push": { enabled: 1 },
    };

    return config;
  });
};
