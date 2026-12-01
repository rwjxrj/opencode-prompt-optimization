import { Rpc } from "@opencode/plugin/rpc"
import type { OptimizeInput } from "./types.js"

const composerModelSchema = {
  type: "object",
  properties: {
    providerID: { type: "string" },
    modelID: { type: "string" },
    variant: { type: "string" },
  },
  required: ["providerID", "modelID"],
  additionalProperties: false,
} as const

export const PromptOptimization = Rpc.define({
  id: "prompt-optimization",
  events: {},
  methods: {
    optimize: {
      input: {
        type: "object",
        properties: {
          // The GUI masks `@refs` and a leading `/command` as `[[refN]]`; the reply must keep every placeholder.
          text: { type: "string" },
          mode: { enum: ["concise", "balanced", "full"] },
          round: { type: "integer", minimum: 1 },
          previous: { type: "string" },
          sessionID: { type: "string" },
          directory: { type: "string" },
          composerModel: composerModelSchema,
          modelPreference: { type: "string" },
          variant: { type: "string" },
          projectContext: { type: "boolean" },
          projectContextFiles: { type: "array", items: { type: "string" } },
          contextGlobalFiles: { type: "array", items: { type: "string" } },
          contextReadMode: { enum: ["first", "all"] },
          contextIncludeGlobal: { type: "boolean" },
          language: { enum: ["zh", "en", "input"] },
        },
        required: ["text", "mode", "round"],
        additionalProperties: false,
      },
      output: {
        type: "object",
        properties: {
          ok: { type: "boolean" },
          text: { type: "string" },
          model: { type: "string" },
          code: { type: "string" },
          message: { type: "string" },
        },
        required: ["ok"],
        additionalProperties: false,
      },
    },
    catalog: {
      input: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      output: {
        type: "object",
        properties: {
          providers: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                name: { type: "string" },
                models: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      id: { type: "string" },
                      name: { type: "string" },
                      context: { type: "integer" },
                      tags: { type: "array", items: { enum: ["reasoning", "fast"] } },
                      variants: { type: "array", items: { type: "string" } },
                      recommended: { type: "boolean" },
                    },
                    required: ["id", "name", "tags"],
                    additionalProperties: false,
                  },
                },
              },
              required: ["id", "name", "models"],
              additionalProperties: false,
            },
          },
        },
        required: ["providers"],
        additionalProperties: false,
      },
    },
    contextInfo: {
      input: {
        type: "object",
        properties: {
          projectFiles: { type: "array", items: { type: "string" } },
          globalFiles: { type: "array", items: { type: "string" } },
          directory: { type: "string" },
        },
        additionalProperties: false,
      },
      output: {
        type: "object",
        properties: {
          projectDir: { type: "string" },
          globalDir: { type: "string" },
          entries: {
            type: "array",
            items: {
              type: "object",
              properties: {
                source: { enum: ["project", "global"] },
                name: { type: "string" },
                path: { type: "string" },
                exists: { type: "boolean" },
              },
              required: ["source", "name", "path", "exists"],
              additionalProperties: false,
            },
          },
        },
        required: ["projectDir", "globalDir", "entries"],
        additionalProperties: false,
      },
    },
  },
})

export type PromptOptimizationInput = OptimizeInput
