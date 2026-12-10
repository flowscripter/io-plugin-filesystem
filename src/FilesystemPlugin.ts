import { PLUGGABLE_IO_FRAMEWORK_PROVIDER_FACTORY_EXTENSION_POINT } from "@flowscripter/pluggable-io-framework-api";
import type {
  ExtensionDescriptor,
  ExtensionFactory,
  Plugin,
} from "@flowscripter/dynamic-plugin-framework/plugin";
import { filesystemIOProviderFactory } from "./FilesystemIOProviderFactory.ts";
import packageJson from "../package.json" with { type: "json" };

const API_PACKAGE = "@flowscripter/pluggable-io-framework-api";

const filesystemExtensionFactory: ExtensionFactory = {
  create: () => Promise.resolve(filesystemIOProviderFactory),
};

const filesystemExtensionDescriptor: ExtensionDescriptor = {
  extensionPoint: PLUGGABLE_IO_FRAMEWORK_PROVIDER_FACTORY_EXTENSION_POINT,
  factory: filesystemExtensionFactory,
};

const filesystemPlugin: Plugin = {
  extensionDescriptors: [filesystemExtensionDescriptor],
  // The range is the package.json peer dependency; tsc copies package.json into dist/.
  sharedModules: { [API_PACKAGE]: packageJson.peerDependencies[API_PACKAGE] },
};

export default filesystemPlugin;
