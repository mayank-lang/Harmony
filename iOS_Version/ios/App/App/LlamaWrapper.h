#pragma once
 
#import <Foundation/Foundation.h>
 
/**
 * LlamaWrapper — Objective-C++ wrapper around the llama.cpp C API.
 *
 * Swift cannot call C++ directly. This Obj-C class acts as the bridge:
 *   Swift  →  LlamaWrapper (Obj-C)  →  llama.cpp (C++)
 *
 * The interface mirrors LlamaJNI.java exactly so LlamaPlugin.swift
 * reads identically to LlamaPlugin.java on the Android side.
 */
@interface LlamaWrapper : NSObject
 
/** Load model from absolute filesystem path. Returns 0 on success. */
- (int)loadModel:(NSString *)modelPath;
 
/**
 * Tokenise prompt, fill KV cache, configure sampler.
 * Must be called before nextToken.
 * temperature < 0.05 → greedy (generateOnce), ~0.7 → chat.
 */
- (int)initGeneration:(NSString *)prompt
           maxTokens:(int)maxTokens
          temperature:(float)temperature;
 
/** Returns next generated token string. Empty string when complete. */
- (nullable NSString *)nextToken;
 
/** Returns YES when generation has finished (EOS or maxTokens reached). */
- (BOOL)isComplete;
 
/** Free model and context. */
- (void)unloadModel;
 
@end
