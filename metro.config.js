const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
const generatedSdkRoot = path.join(projectRoot, 'sdks/mobile-v1/typescript');
const config = getDefaultConfig(projectRoot);

config.watchFolders = [projectRoot, generatedSdkRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
];

module.exports = config;
