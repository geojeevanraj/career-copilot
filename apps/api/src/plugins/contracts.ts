import type { FastifyInstance } from "fastify";

/**
 * Metadata descriptor for modular application plugins.
 */
export interface PluginMetadata {
  /** Uniquely identifies the plugin within the registry. */
  name: string;
  /** List of plugin names that must be registered prior to this plugin. */
  dependencies?: string[];
  /** If true, the plugin context is encapsulated. Typically false for shared decorators. */
  encapsulate?: boolean;
}

/**
 * Standard contract to register modular application plugins.
 */
export interface PluginRegistration {
  /** Metadata parameters describing plugin names and requirements. */
  metadata: PluginMetadata;
  /** Async registration hook executing Fastify register routines. */
  register(app: FastifyInstance): Promise<void>;
}
