const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
// the course screens are packed into the app as one file: assets/web/calym.html
config.resolver.assetExts.push('html');

module.exports = config;
