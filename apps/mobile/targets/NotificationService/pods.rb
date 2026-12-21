# `use_frameworks!` is per target, so the app's
# setting does not reach this block. CocoaPods resolves one version
# of a pod for every target, so the extension links the FirebaseMessaging that
# @react-native-firebase/messaging requires for the app.
use_frameworks! :linkage => :static
pod 'FirebaseMessaging'

# FirebaseMessaging alone pulls every GoogleUtilities subspec
# the app's pods do except MethodSwizzler, and a different subspec set makes a
# second variant (GoogleUtilities-<hash>) whose GoogleUtilities.framework and
# GoogleUtilities_Privacy.bundle land on the same path as the first one's in an
# archive: "Multiple commands produce ... GoogleUtilities_Privacy.bundle".
# A Debug build keeps per-target product folders and never shows it.
pod 'GoogleUtilities/MethodSwizzler'
