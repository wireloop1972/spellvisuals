import * as THREE from 'three';
import { Text } from 'troika-three-text';

// Import calculated spell data
import spellEffectsData from '../../spell_effects_data.json';

export type SpellElement = 'fire' | 'ice' | 'lightning' | 'acid' | 'force' | 'necrotic' | 'radiant' | 'psychic' | 'thunder' | 'poison';
export type EffectQuality = 'low' | 'medium' | 'high' | 'ultra';
export type DamageType = 'damage' | 'heal' | 'save_success' | 'save_failure' | 'critical' | 'miss';

export interface SpellEffectConfig {
  type: 'projectile' | 'cone_aoe' | 'sphere_aoe' | 'line_aoe' | 'caster_aura';
  element: SpellElement;
  particle_count: number;
  lifetime: number;
  colors: string[];
  size_range: [number, number];
  shader_params: Record<string, number>;
  positions?: number[][];
  velocities?: number[][];
  trail_positions?: number[][];
  base_velocity?: number[];
  velocity_variance?: number;
  emission_rate?: number;
  emission_duration?: number;
  direction?: THREE.Vector3; // Direction for cone alignment
}

export interface DamageTextConfig {
  text: string;
  world_position: number[];
  duration: number;
  peak_height: number;
  color: string;
  scale: number;
  fade_start: number;
  animation_curve: string;
}

export class SpellEffectsSystem {
  private scene: THREE.Scene;
  private activeEffects: Map<string, THREE.Group> = new Map();
  private animatedEffects: Map<string, { particles: THREE.Points; startTime: number; config: SpellEffectConfig }> = new Map();
  private fadeOutEffects: Map<string, { effect: THREE.Group; startTime: number; duration: number; originalOpacity: number }> = new Map();
  private damageTextPool: Text[] = [];
  private activeDamageTexts: Text[] = [];
  private effectQuality: EffectQuality = 'medium';
  
  // Element-specific configurations
  private elementConfigs: Record<SpellElement, {
    colors: string[];
    particleTexture?: string;
    shaderUniforms: Record<string, any>;
  }> = {
    fire: {
      colors: ['#ff6b35', '#ff4500', '#ffa500'],
      shaderUniforms: {
        heat_distortion: 0.3,
        glow_intensity: 1.2,
        flicker_speed: 8.0
      }
    },
    ice: {
      colors: ['#00bfff', '#87ceeb', '#b0e0e6', '#ffffff'],
      shaderUniforms: {
        crystalline_effect: 0.8,
        glow_intensity: 1.2,
        frost_intensity: 0.7,
        ice_shards: 0.6,
        freezing_effect: 0.9
      }
    },
    lightning: {
      colors: ['#00bfff', '#87ceeb', '#ffffff'], // Electric blue-white lightning
      shaderUniforms: {
        electric_arc: 0.8,
        glow_intensity: 1.5,
        flicker_speed: 15.0
      }
    },
    acid: {
      colors: ['#32cd32', '#7cfc00', '#adff2f', '#9acd32'],
      shaderUniforms: {
        bubble_effect: 0.8,
        glow_intensity: 1.1,
        corrosion_intensity: 0.6,
        sizzle_effect: 0.7,
        splash_intensity: 0.9
      }
    },
    force: {
      colors: ['#8b5cf6', '#a78bfa', '#c4b5fd'],
      shaderUniforms: {
        distortion_waves: 0.7,
        glow_intensity: 1.0,
        energy_ripples: 0.6
      }
    },
    necrotic: {
      colors: ['#6b7280', '#4b5563', '#374151'],
      shaderUniforms: {
        decay_effect: 0.8,
        glow_intensity: 0.6,
        shadow_tendrils: 0.5
      }
    },
    radiant: {
      colors: ['#fbbf24', '#f59e0b', '#ffffff'],
      shaderUniforms: {
        holy_light: 0.9,
        glow_intensity: 1.4,
        sparkle_effect: 0.7
      }
    },
    psychic: {
      colors: ['#ec4899', '#f472b6', '#fbbf24'],
      shaderUniforms: {
        mind_distortion: 0.6,
        glow_intensity: 1.1,
        pulsing_effect: 0.8
      }
    },
    thunder: {
      colors: ['#0ea5e9', '#38bdf8', '#ffffff'],
      shaderUniforms: {
        sonic_waves: 0.7,
        glow_intensity: 1.0,
        vibration_effect: 0.5
      }
    },
    poison: {
      colors: ['#8b5cf6', '#22c55e', '#65a30d'],
      shaderUniforms: {
        toxic_cloud: 0.6,
        glow_intensity: 0.8,
        dripping_effect: 0.4
      }
    }
  };

  constructor(scene: THREE.Scene, quality: EffectQuality = 'medium') {
    this.scene = scene;
    this.effectQuality = quality;
    this.initializeDamageTextPool();
  }

  private initializeDamageTextPool(): void {
    // Pre-create text objects to avoid runtime allocation
    for (let i = 0; i < 20; i++) {
      const text = new Text();
      text.fontSize = 0.3;
      text.font = 'Arial, sans-serif';
      text.anchorX = 'center';
      text.anchorY = 'middle';
      text.visible = false;
      this.damageTextPool.push(text);
      this.scene.add(text);
    }
  }

  /**
   * Create a spell effect based on spell name and parameters
   */
  public createSpellEffect(
    spellName: string,
    element: SpellElement,
    startPos: THREE.Vector3,
    endPos?: THREE.Vector3,
    direction?: THREE.Vector3,
    spellMeta?: any
  ): string {
    const effectId = `${spellName}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    let effectConfig: SpellEffectConfig;
    
    // Determine effect type based on spell name and metadata
    const spellLower = spellName.toLowerCase();
    
    if (spellLower.includes('bolt') || spellLower.includes('ray')) {
      effectConfig = this.createProjectileEffect(element, startPos, endPos!);
    } else if (spellLower.includes('hands') || spellLower.includes('cone')) {
      // Get cone range from spell metadata (convert feet to units)
      const coneRange = spellMeta?.aoeSizeFeet ? spellMeta.aoeSizeFeet / 5 : 3.0;
      effectConfig = this.createConeEffect(element, startPos, direction!, coneRange);
    } else if (spellLower.includes('splash')) {
      // Acid Splash - sphere AoE at target location
      const sphereRadius = spellMeta?.aoeSizeFeet ? spellMeta.aoeSizeFeet / 5 : 1.0;
      effectConfig = this.createSphereEffect(element, endPos || startPos, sphereRadius);
    } else if (spellLower.includes('ball') || spellLower.includes('burst')) {
      const sphereRadius = spellMeta?.aoeSizeFeet ? spellMeta.aoeSizeFeet / 5 : 2.0;
      effectConfig = this.createSphereEffect(element, endPos || startPos, sphereRadius);
    } else {
      // Default to projectile
      effectConfig = this.createProjectileEffect(element, startPos, endPos!);
    }

    const effectGroup = this.buildEffect(effectConfig);
    effectGroup.position.copy(startPos);
    
    this.scene.add(effectGroup);
    this.activeEffects.set(effectId, effectGroup);
    
    // Register for animation if it contains particles
    effectGroup.traverse((child) => {
      if (child instanceof THREE.Points) {
        this.animatedEffects.set(effectId, {
          particles: child,
          startTime: Date.now(),
          config: effectConfig
        });
      }
    });
    
    // Professional fade-out instead of abrupt cleanup
    const fadeOutDuration = 2.0; // 2 second fade-out
    setTimeout(() => {
      this.startFadeOut(effectId, fadeOutDuration);
    }, (effectConfig.lifetime - fadeOutDuration) * 1000);
    
    return effectId;
  }

  /**
   * Create caster aura effect during spell casting
   */
  public createCasterAura(
    casterId: string,
    element: SpellElement,
    casterPos: THREE.Vector3,
    duration: number = 1.5
  ): string {
    const effectId = `caster_aura_${casterId}_${Date.now()}`;
    
    const config = this.createCasterAuraEffect(element, casterPos, duration);
    const effectGroup = this.buildCasterAura(config);
    effectGroup.position.copy(casterPos);
    
    this.scene.add(effectGroup);
    this.activeEffects.set(effectId, effectGroup);
    
    // Professional fade-out for caster aura
    const fadeOutDuration = 1.0; // 1 second fade-out
    setTimeout(() => {
      this.startFadeOut(effectId, fadeOutDuration);
    }, (duration - fadeOutDuration) * 1000);
    
    return effectId;
  }

  /**
   * Show floating damage text
   */
  public showDamageText(
    damage: number,
    position: THREE.Vector3,
    damageType: DamageType = 'damage'
  ): void {
    const text = this.getDamageTextFromPool();
    if (!text) return;

    // Configure text
    text.text = damage.toString();
    text.color = this.getDamageColor(damageType);
    text.position.copy(position);
    text.visible = true;
    
    // Calculate scale based on damage
    const baseScale = 0.3;
    const scaleMultiplier = Math.min(1.0 + (damage / 50.0), 2.0);
    text.fontSize = baseScale * scaleMultiplier;
    
    this.activeDamageTexts.push(text);
    
    // Animate upward with fade
    this.animateDamageText(text, position, damageType);
  }

  private createProjectileEffect(
    element: SpellElement,
    startPos: THREE.Vector3,
    endPos: THREE.Vector3
  ): SpellEffectConfig {
    const direction = new THREE.Vector3().subVectors(endPos, startPos);
    const distance = direction.length();
    
    return {
      type: 'projectile',
      element,
      particle_count: this.getParticleCount() / 3,
      lifetime: distance / 15.0, // Speed of 15 units/second
      colors: this.elementConfigs[element].colors,
      size_range: [0.05, 0.15],
      base_velocity: direction.normalize().multiplyScalar(15).toArray(),
      velocity_variance: 2.0,
      emission_rate: 100,
      shader_params: this.elementConfigs[element].shaderUniforms
    };
  }

  private createConeEffect(
    element: SpellElement,
    startPos: THREE.Vector3,
    direction: THREE.Vector3,
    coneRange: number = 3.0
  ): SpellEffectConfig {
    // Adjust effects based on element and cone size
    let lifetime = 2.0;
    let particleCount = this.getParticleCount();
    let sizeRange: [number, number] = [0.04, 0.15];
    
    // Element-specific adjustments
    if (element === 'ice') {
      lifetime = 3.0; // Ice effects last longer
      sizeRange = [0.03, 0.12]; // Smaller, sharper ice shards
      particleCount = Math.floor(particleCount * 1.2); // More particles for dense ice effect
    } else if (element === 'acid') {
      lifetime = 1.8; // Acid effects are quicker
      sizeRange = [0.05, 0.18]; // Larger bubbles
    }
    
    // Scale particle count with cone size
    const sizeMultiplier = Math.min(coneRange / 3.0, 4.0); // Cap at 4x for performance
    particleCount = Math.floor(particleCount * sizeMultiplier);
    
    return {
      type: 'cone_aoe',
      element,
      particle_count: particleCount,
      lifetime,
      colors: this.elementConfigs[element].colors,
      size_range: sizeRange,
      emission_duration: 0.8,
      // Store direction and range for proper alignment
      direction: direction.clone().normalize(),
      shader_params: {
        ...this.elementConfigs[element].shaderUniforms,
        turbulence: element === 'ice' ? 0.3 : 0.6, // Less turbulence for ice (more directed)
        upward_force: element === 'ice' ? 0.8 : 1.5, // Less upward force for ice
        spread_factor: 1.2,
        cone_range: coneRange // Store cone range for animation
      }
    };
  }

  private createSphereEffect(
    element: SpellElement,
    centerPos: THREE.Vector3,
    sphereRadius: number = 1.0
  ): SpellEffectConfig {
    // Adjust effects based on element and sphere size
    let lifetime = 1.5;
    let particleCount = this.getParticleCount();
    let sizeRange: [number, number] = [0.06, 0.20];
    
    // Element-specific adjustments
    if (element === 'acid') {
      lifetime = 2.0; // Acid effects linger longer
      sizeRange = [0.08, 0.25]; // Larger acid bubbles
      particleCount = Math.floor(particleCount * 0.8); // Fewer, larger particles
    }
    
    // Scale particle count with sphere size
    const sizeMultiplier = Math.min(sphereRadius / 1.0, 3.0); // Cap at 3x for performance
    particleCount = Math.floor(particleCount * sizeMultiplier);
    
    return {
      type: 'sphere_aoe',
      element,
      particle_count: particleCount,
      lifetime,
      colors: this.elementConfigs[element].colors,
      size_range: sizeRange,
      emission_duration: 0.3,
      shader_params: {
        ...this.elementConfigs[element].shaderUniforms,
        explosion_force: element === 'acid' ? 4.0 : 8.0, // Slower expansion for acid
        radial_expansion: 1.0,
        sphere_radius: sphereRadius // Store sphere radius for animation
      }
    };
  }

  private createCasterAuraEffect(
    element: SpellElement,
    casterPos: THREE.Vector3,
    duration: number
  ): SpellEffectConfig {
    // Use bluish-green colors for caster aura regardless of spell element
    const casterColors = ['#00ffcc', '#00ccaa', '#33ff99', '#66ffbb'];
    
    return {
      type: 'caster_aura',
      element,
      particle_count: this.getParticleCount() / 2,
      lifetime: duration,
      colors: casterColors, // Bluish-green colors
      size_range: [0.015, 0.06], // Smaller particles (half the original size)
      emission_duration: duration * 0.3,
      shader_params: {
        ...this.elementConfigs[element].shaderUniforms,
        rotation_speed: 3.0, // Faster rotation for more dynamic effect
        expansion_rate: 0.8, // Faster expansion
        glow_intensity: 1.3 // More glow
      }
    };
  }

  private buildEffect(config: SpellEffectConfig): THREE.Group {
    const group = new THREE.Group();
    
    // Create particle system based on type
    switch (config.type) {
      case 'projectile':
        group.add(this.createProjectileParticles(config));
        break;
      case 'cone_aoe':
        const coneParticles = this.createConeParticles(config);
        // Direction is already baked into particle positions and velocities
        // No rotation needed since we calculated world-space coordinates
        group.add(coneParticles);
        break;
      case 'sphere_aoe':
        group.add(this.createSphereParticles(config));
        break;
    }
    
    return group;
  }

  private buildCasterAura(config: SpellEffectConfig): THREE.Group {
    const group = new THREE.Group();
    
    // Create ring particles around caster
    const particles = this.createAuraParticles(config);
    group.add(particles);
    
    // Add ground ring effect
    const groundRing = this.createGroundRing(config);
    group.add(groundRing);
    
    return group;
  }

  private createProjectileParticles(config: SpellEffectConfig): THREE.Points {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(config.particle_count * 3);
    const velocities = new Float32Array(config.particle_count * 3);
    const colors = new Float32Array(config.particle_count * 3);
    const sizes = new Float32Array(config.particle_count);
    const lifetimes = new Float32Array(config.particle_count);
    
    // Get direction vector from base_velocity
    const direction = config.base_velocity ? new THREE.Vector3().fromArray(config.base_velocity).normalize() : new THREE.Vector3(1, 0, 0);
    const trailLength = 2.0; // Length of the particle trail
    
    // Generate trail particles along the direction vector
    for (let i = 0; i < config.particle_count; i++) {
      const t = i / (config.particle_count - 1);
      
      // Position along the direction vector with some spread
      const basePos = direction.clone().multiplyScalar(t * trailLength);
      const spread = 0.15; // Reduced spread for tighter trail
      
      positions[i * 3] = basePos.x + (Math.random() - 0.5) * spread;
      positions[i * 3 + 1] = basePos.y + (Math.random() - 0.5) * spread;
      positions[i * 3 + 2] = basePos.z + (Math.random() - 0.5) * spread;
      
      // Velocity in the direction of travel with some variation
      const velocityMagnitude = 12 + Math.random() * 6; // Speed variation
      const velocityVariance = config.velocity_variance || 2.0;
      
      velocities[i * 3] = direction.x * velocityMagnitude + (Math.random() - 0.5) * velocityVariance;
      velocities[i * 3 + 1] = direction.y * velocityMagnitude + (Math.random() - 0.5) * velocityVariance;
      velocities[i * 3 + 2] = direction.z * velocityMagnitude + (Math.random() - 0.5) * velocityVariance;
      
      // Color variation with brightness
      const colorIndex = Math.floor(Math.random() * config.colors.length);
      const color = new THREE.Color(config.colors[colorIndex]);
      const brightness = 0.8 + Math.random() * 0.2; // Slight brightness variation
      colors[i * 3] = color.r * brightness;
      colors[i * 3 + 1] = color.g * brightness;
      colors[i * 3 + 2] = color.b * brightness;
      
      // Size variation
      const sizeVariation = 0.7 + Math.random() * 0.3;
      sizes[i] = (config.size_range[0] + Math.random() * (config.size_range[1] - config.size_range[0])) * sizeVariation;
      
      // Lifetime variation for more dynamic effect
      lifetimes[i] = config.lifetime * (0.9 + Math.random() * 0.2);
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('velocity', new THREE.BufferAttribute(velocities, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    
    const material = this.createParticleMaterial(config);
    return new THREE.Points(geometry, material);
  }

  private createConeParticles(config: SpellEffectConfig): THREE.Points {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(config.particle_count * 3);
    const velocities = new Float32Array(config.particle_count * 3);
    const colors = new Float32Array(config.particle_count * 3);
    const sizes = new Float32Array(config.particle_count);
    const lifetimes = new Float32Array(config.particle_count);
    
    // Get cone range and direction from config using CODE-BASED calculations
    const coneRange = config.shader_params.cone_range || 3.0;
    const direction = config.direction || new THREE.Vector3(0, 0, 1);
    const isIce = config.element === 'ice';
    const isAcid = config.element === 'acid';
    
    // Calculate cone angle using CODE (60 degree cone = π/3 radians)
    const coneHalfAngle = Math.PI / 6; // 30 degrees (half of 60)
    
    // Generate cone particles with PROPER direction alignment using CODE
    for (let i = 0; i < config.particle_count; i++) {
      // Calculate distance and angle using CODE-BASED approach
      const distance = Math.random() * coneRange;
      const spreadAngle = (Math.random() - 0.5) * coneHalfAngle * 2; // ±30 degrees
      const rotationAngle = Math.random() * Math.PI * 2; // 0-360 degrees
      
      // Height variation based on element (CODE-BASED)
      let height;
      if (isIce) {
        height = Math.random() * 0.2; // Ice stays lower, more horizontal
      } else if (isAcid) {
        height = Math.random() * 0.4; // Acid has more vertical spread
      } else {
        height = Math.random() * 0.3; // Default
      }
      
      // Calculate world-space position using trigonometry (CODE-BASED)
      const baseAngle = Math.atan2(direction.x, direction.z);
      const particleAngle = baseAngle + spreadAngle;
      const spread = distance * Math.tan(Math.abs(spreadAngle));
      
      positions[i * 3] = distance * Math.sin(particleAngle) + Math.cos(rotationAngle) * spread;
      positions[i * 3 + 1] = height;
      positions[i * 3 + 2] = distance * Math.cos(particleAngle) + Math.sin(rotationAngle) * spread;
      
      // Calculate velocity using CODE-BASED directional approach
      let velocityMagnitude;
      if (isIce) {
        velocityMagnitude = 4 + Math.random() * 6; // Ice moves faster, more directed
      } else if (isAcid) {
        velocityMagnitude = 2 + Math.random() * 3; // Acid moves slower, more bubbly
      } else {
        velocityMagnitude = 3 + Math.random() * 4; // Default fire
      }
      
      // Calculate velocity direction using same angle as position (CONSISTENT DIRECTION)
      const particleAngle = baseAngle + spreadAngle;
      velocities[i * 3] = Math.sin(particleAngle) * velocityMagnitude;
      velocities[i * 3 + 1] = height * 2 + Math.random() * (isAcid ? 2.5 : 1.5); // More upward for acid bubbles
      velocities[i * 3 + 2] = Math.cos(particleAngle) * velocityMagnitude;
      
      // Color with element-specific variation
      const colorIndex = Math.floor(Math.random() * config.colors.length);
      const color = new THREE.Color(config.colors[colorIndex]);
      
      let brightness;
      if (isIce) {
        brightness = 0.9 + Math.random() * 0.1; // Ice is brighter, more crystalline
      } else if (isAcid) {
        brightness = 0.6 + Math.random() * 0.4; // Acid has more variation
      } else {
        brightness = 0.7 + Math.random() * 0.3; // Default
      }
      
      colors[i * 3] = color.r * brightness;
      colors[i * 3 + 1] = color.g * brightness;
      colors[i * 3 + 2] = color.b * brightness;
      
      // Size variation based on element
      let sizeVariation;
      if (isIce) {
        sizeVariation = 0.3 + Math.random() * 0.4; // Ice shards are smaller and more varied
      } else if (isAcid) {
        sizeVariation = 0.7 + Math.random() * 0.6; // Acid bubbles are larger
      } else {
        sizeVariation = 0.5 + Math.random() * 0.5; // Default
      }
      
      sizes[i] = (config.size_range[0] + Math.random() * (config.size_range[1] - config.size_range[0])) * sizeVariation;
      
      // Lifetime variation for more dynamic effect
      lifetimes[i] = config.lifetime * (0.8 + Math.random() * 0.4);
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('velocity', new THREE.BufferAttribute(velocities, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    
    const material = this.createParticleMaterial(config);
    return new THREE.Points(geometry, material);
  }

  private createSphereParticles(config: SpellEffectConfig): THREE.Points {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(config.particle_count * 3);
    const velocities = new Float32Array(config.particle_count * 3);
    const colors = new Float32Array(config.particle_count * 3);
    const sizes = new Float32Array(config.particle_count);
    const lifetimes = new Float32Array(config.particle_count);
    
    // Get sphere radius from shader params
    const sphereRadius = config.shader_params.sphere_radius || 1.0;
    const isAcid = config.element === 'acid';
    
    // Generate sphere explosion particles
    for (let i = 0; i < config.particle_count; i++) {
      // Random direction for explosion
      const phi = Math.random() * Math.PI * 2;
      const theta = Math.random() * Math.PI;
      
      // Start particles closer to center for more realistic explosion
      const startRadius = Math.random() * (sphereRadius * 0.3);
      
      positions[i * 3] = startRadius * Math.sin(theta) * Math.cos(phi);
      positions[i * 3 + 1] = startRadius * Math.cos(theta);
      positions[i * 3 + 2] = startRadius * Math.sin(theta) * Math.sin(phi);
      
      // Velocity outward from center
      const explosionForce = config.shader_params.explosion_force || 8.0;
      const velocityMagnitude = explosionForce + Math.random() * 4;
      
      velocities[i * 3] = Math.sin(theta) * Math.cos(phi) * velocityMagnitude;
      velocities[i * 3 + 1] = Math.cos(theta) * velocityMagnitude * (isAcid ? 0.7 : 1.0); // Less upward for acid
      velocities[i * 3 + 2] = Math.sin(theta) * Math.sin(phi) * velocityMagnitude;
      
      // Color with element-specific variation
      const colorIndex = Math.floor(Math.random() * config.colors.length);
      const color = new THREE.Color(config.colors[colorIndex]);
      
      let brightness;
      if (isAcid) {
        brightness = 0.7 + Math.random() * 0.3; // Acid has good brightness variation
      } else {
        brightness = 0.8 + Math.random() * 0.2; // Default
      }
      
      colors[i * 3] = color.r * brightness;
      colors[i * 3 + 1] = color.g * brightness;
      colors[i * 3 + 2] = color.b * brightness;
      
      // Size variation based on element
      let sizeVariation;
      if (isAcid) {
        sizeVariation = 0.8 + Math.random() * 0.4; // Acid bubbles are larger and more varied
      } else {
        sizeVariation = 0.6 + Math.random() * 0.4; // Default
      }
      
      sizes[i] = (config.size_range[0] + Math.random() * (config.size_range[1] - config.size_range[0])) * sizeVariation;
      
      // Lifetime variation
      lifetimes[i] = config.lifetime * (0.8 + Math.random() * 0.4);
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('velocity', new THREE.BufferAttribute(velocities, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    
    const material = this.createParticleMaterial(config);
    return new THREE.Points(geometry, material);
  }

  private createAuraParticles(config: SpellEffectConfig): THREE.Points {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(config.particle_count * 3);
    const colors = new Float32Array(config.particle_count * 3);
    const sizes = new Float32Array(config.particle_count);
    const velocities = new Float32Array(config.particle_count * 3);
    const lifetimes = new Float32Array(config.particle_count);
    
    // Generate multiple rings of particles around caster for layered effect
    for (let i = 0; i < config.particle_count; i++) {
      const ringIndex = Math.floor(i / (config.particle_count / 3)); // 3 rings
      const angle = (i / config.particle_count) * Math.PI * 4 + Math.random() * 0.5; // More variation
      
      // Multiple ring radii for layered effect
      const baseRadius = 0.4 + ringIndex * 0.3;
      const radius = baseRadius + Math.random() * 0.2;
      const height = Math.random() * 1.8;
      
      positions[i * 3] = radius * Math.cos(angle);
      positions[i * 3 + 1] = height;
      positions[i * 3 + 2] = radius * Math.sin(angle);
      
      // Spiral upward velocity
      const spiralSpeed = 0.5 + Math.random() * 0.3;
      velocities[i * 3] = -Math.sin(angle) * spiralSpeed; // Tangential
      velocities[i * 3 + 1] = 0.3 + Math.random() * 0.5; // Upward
      velocities[i * 3 + 2] = Math.cos(angle) * spiralSpeed; // Tangential
      
      // Bluish-green color with shimmer effect
      const colorIndex = Math.floor(Math.random() * config.colors.length);
      const color = new THREE.Color(config.colors[colorIndex]);
      const shimmer = 0.8 + Math.random() * 0.2; // Brightness variation
      colors[i * 3] = color.r * shimmer;
      colors[i * 3 + 1] = color.g * shimmer;
      colors[i * 3 + 2] = color.b * shimmer;
      
      // Smaller, more varied sizes
      const sizeVariation = 0.6 + Math.random() * 0.4;
      sizes[i] = (config.size_range[0] + Math.random() * (config.size_range[1] - config.size_range[0])) * sizeVariation;
      
      // Varied lifetimes for more organic feel
      lifetimes[i] = config.lifetime * (0.7 + Math.random() * 0.6);
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    
    const material = this.createParticleMaterial(config);
    return new THREE.Points(geometry, material);
  }

  private createGroundRing(config: SpellEffectConfig): THREE.Mesh {
    const geometry = new THREE.RingGeometry(0.8, 1.0, 32);
    const material = new THREE.MeshBasicMaterial({
      color: config.colors[0],
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide
    });
    
    const ring = new THREE.Mesh(geometry, material);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.01;
    
    return ring;
  }

  private createParticleMaterial(config: SpellEffectConfig): THREE.PointsMaterial {
    return new THREE.PointsMaterial({
      size: config.size_range[1] * 1.5, // Larger particles for better visibility
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.9,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      alphaTest: 0.1, // Better alpha handling
      fog: false, // Particles not affected by fog
      map: this.createProfessionalTexture(config.element) // Add professional texture
    });
  }
  
  /**
   * Create professional particle texture based on element
   */
  private createProfessionalTexture(element: SpellElement): THREE.Texture {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    
    const elementConfig = this.elementConfigs[element];
    const primaryColor = elementConfig.colors[0];
    
    // Create radial gradient for smooth particle appearance
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    
    if (element === 'fire') {
      gradient.addColorStop(0, '#ffffff'); // Hot white center
      gradient.addColorStop(0.2, '#ffff88');
      gradient.addColorStop(0.4, primaryColor);
      gradient.addColorStop(0.7, '#ff4400');
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
    } else if (element === 'ice') {
      gradient.addColorStop(0, '#ffffff'); // Crystalline white center
      gradient.addColorStop(0.3, primaryColor);
      gradient.addColorStop(0.6, '#87ceeb');
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
    } else if (element === 'lightning') {
      gradient.addColorStop(0, '#ffffff'); // Bright electric center
      gradient.addColorStop(0.1, '#00bfff'); // Electric blue
      gradient.addColorStop(0.4, '#87ceeb'); // Sky blue
      gradient.addColorStop(0.8, '#1e90ff'); // Deeper blue
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
    } else if (element === 'acid') {
      gradient.addColorStop(0, primaryColor);
      gradient.addColorStop(0.4, '#7cfc00');
      gradient.addColorStop(0.7, '#32cd32');
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
    } else {
      // Default for other elements
      gradient.addColorStop(0, '#ffffff');
      gradient.addColorStop(0.3, primaryColor);
      gradient.addColorStop(0.7, primaryColor);
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
    }
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
    
    // Add subtle noise for realism
    const imageData = ctx.getImageData(0, 0, 128, 128);
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
      const noise = (Math.random() - 0.5) * 10;
      data[i] = Math.max(0, Math.min(255, data[i] + noise));     // R
      data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + noise)); // G
      data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + noise)); // B
    }
    ctx.putImageData(imageData, 0, 0);
    
    const texture = new THREE.Texture(canvas);
    texture.needsUpdate = true;
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    return texture;
  }

  private getDamageTextFromPool(): Text | null {
    if (this.damageTextPool.length === 0) return null;
    return this.damageTextPool.pop()!;
  }

  private returnDamageTextToPool(text: Text): void {
    text.visible = false;
    text.position.set(0, 0, 0);
    this.damageTextPool.push(text);
    
    const index = this.activeDamageTexts.indexOf(text);
    if (index > -1) {
      this.activeDamageTexts.splice(index, 1);
    }
  }

  private getDamageColor(damageType: DamageType): string {
    const colors = {
      damage: '#ff4444',
      heal: '#44ff44',
      save_success: '#ffff44',
      save_failure: '#ff8844',
      critical: '#ff0000',
      miss: '#888888'
    };
    return colors[damageType];
  }

  private animateDamageText(text: Text, startPos: THREE.Vector3, damageType: DamageType): void {
    const duration = 2000; // 2 seconds
    const startTime = Date.now();
    const peakHeight = 1.5;
    
    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = elapsed / duration;
      
      if (progress >= 1.0) {
        this.returnDamageTextToPool(text);
        return;
      }
      
      // Ease-out cubic curve
      const easeProgress = 1 - Math.pow(1 - progress, 3);
      
      // Update position
      text.position.y = startPos.y + easeProgress * peakHeight;
      
      // Fade out in last 30% of animation
      if (progress > 0.7) {
        const fadeProgress = (progress - 0.7) / 0.3;
        text.material.opacity = 1 - fadeProgress;
      }
      
      requestAnimationFrame(animate);
    };
    
    animate();
  }

  private getParticleCount(): number {
    const budgets = {
      low: 50,
      medium: 150,
      high: 300,
      ultra: 500
    };
    return budgets[this.effectQuality];
  }

  /**
   * Update particle animations (call this in your render loop)
   */
  public updateAnimations(): void {
    const currentTime = Date.now();
    
    // Update fade-out animations
    this.updateFadeOutAnimations();
    
    for (const [effectId, animData] of this.animatedEffects.entries()) {
      const elapsed = (currentTime - animData.startTime) / 1000; // Convert to seconds
      const progress = Math.min(elapsed / animData.config.lifetime, 1.0);
      
      if (progress >= 1.0) {
        // Effect finished, clean up
        this.animatedEffects.delete(effectId);
        continue;
      }
      
      // Animate particles based on type
      this.animateParticles(animData.particles, animData.config, elapsed, progress);
    }
  }

  private animateParticles(particles: THREE.Points, config: SpellEffectConfig, elapsed: number, progress: number): void {
    const positions = particles.geometry.getAttribute('position') as THREE.BufferAttribute;
    const velocities = particles.geometry.getAttribute('velocity') as THREE.BufferAttribute;
    const colors = particles.geometry.getAttribute('color') as THREE.BufferAttribute;
    
    if (!positions) return;
    
    // Animate based on effect type
    for (let i = 0; i < positions.count; i++) {
      const i3 = i * 3;
      
      // Update positions based on velocities
      if (config.type === 'projectile' && velocities) {
        // Projectile particles move along trajectory
        const deltaTime = 0.016; // 60fps delta
        
        positions.array[i3] += velocities.array[i3] * deltaTime;
        positions.array[i3 + 1] += velocities.array[i3 + 1] * deltaTime;
        positions.array[i3 + 2] += velocities.array[i3 + 2] * deltaTime;
        
        // Add slight gravity effect for more realistic trajectory
        velocities.array[i3 + 1] -= 0.5 * deltaTime; // Gravity
        
        // Add slight turbulence for fire effect
        const turbulence = 0.2;
        positions.array[i3] += Math.sin(elapsed * 8 + i) * turbulence * 0.005;
        positions.array[i3 + 1] += Math.cos(elapsed * 6 + i) * turbulence * 0.005;
        positions.array[i3 + 2] += Math.sin(elapsed * 7 + i) * turbulence * 0.005;
        
      } else if (config.type === 'cone_aoe' && velocities) {
        // Cone particles expand outward and upward with element-specific behavior
        const turbulence = config.shader_params.turbulence || 0.4;
        const upwardForce = config.shader_params.upward_force || 1.5;
        const isIce = config.element === 'ice';
        const isAcid = config.element === 'acid';
        
        positions.array[i3] += velocities.array[i3] * 0.016; // 60fps delta
        positions.array[i3 + 1] += (velocities.array[i3 + 1] + upwardForce * elapsed) * 0.016;
        positions.array[i3 + 2] += velocities.array[i3 + 2] * 0.016;
        
        // Element-specific effects
        if (isIce) {
          // Ice shards: less turbulence, more linear motion, slight downward drift
          positions.array[i3] += Math.sin(elapsed * 2 + i) * turbulence * 0.005;
          positions.array[i3 + 1] -= elapsed * 0.3; // Gravity effect for ice shards
          positions.array[i3 + 2] += Math.cos(elapsed * 1.5 + i) * turbulence * 0.005;
          
          // Slow down over time (ice loses momentum)
          velocities.array[i3] *= 0.998;
          velocities.array[i3 + 1] *= 0.995;
          velocities.array[i3 + 2] *= 0.998;
          
        } else if (isAcid) {
          // Acid bubbles: more chaotic motion, bubbling effect
          const bubbleEffect = Math.sin(elapsed * 8 + i * 2) * 0.02;
          positions.array[i3] += Math.sin(elapsed * 6 + i) * turbulence * 0.015 + bubbleEffect;
          positions.array[i3 + 1] += Math.cos(elapsed * 7 + i) * turbulence * 0.02; // More vertical variation
          positions.array[i3 + 2] += Math.cos(elapsed * 4 + i) * turbulence * 0.015 + bubbleEffect;
          
          // Acid has more erratic velocity changes
          velocities.array[i3] += (Math.random() - 0.5) * 0.1;
          velocities.array[i3 + 1] += (Math.random() - 0.5) * 0.15;
          velocities.array[i3 + 2] += (Math.random() - 0.5) * 0.1;
          
        } else {
          // Default fire behavior
          positions.array[i3] += Math.sin(elapsed * 5 + i) * turbulence * 0.01;
          positions.array[i3 + 2] += Math.cos(elapsed * 3 + i) * turbulence * 0.01;
        }
        
      } else if (config.type === 'sphere_aoe' && velocities) {
        // Sphere particles explode outward with element-specific behavior
        const explosionForce = config.shader_params.explosion_force || 8.0;
        const isAcid = config.element === 'acid';
        
        positions.array[i3] += velocities.array[i3] * 0.016; // 60fps delta
        positions.array[i3 + 1] += velocities.array[i3 + 1] * 0.016;
        positions.array[i3 + 2] += velocities.array[i3 + 2] * 0.016;
        
        // Element-specific effects
        if (isAcid) {
          // Acid bubbles: more chaotic motion, bubbling effect, slower expansion
          const bubbleEffect = Math.sin(elapsed * 10 + i * 3) * 0.03;
          positions.array[i3] += bubbleEffect;
          positions.array[i3 + 1] += Math.cos(elapsed * 8 + i * 2) * 0.02; // Vertical bubbling
          positions.array[i3 + 2] += Math.sin(elapsed * 9 + i * 2.5) * 0.03;
          
          // Slow down over time (acid loses momentum)
          velocities.array[i3] *= 0.995;
          velocities.array[i3 + 1] *= 0.992; // More vertical slowdown
          velocities.array[i3 + 2] *= 0.995;
          
          // Add slight gravity for acid droplets
          velocities.array[i3 + 1] -= 0.8 * 0.016;
        } else {
          // Default explosion behavior with slight gravity
          velocities.array[i3 + 1] -= 2.0 * 0.016; // Gravity
        }
        
      } else if (config.type === 'caster_aura' && velocities) {
        // Aura particles spiral upward
        const rotationSpeed = config.shader_params.rotation_speed || 2.0;
        const expansionRate = config.shader_params.expansion_rate || 0.5;
        
        // Spiral motion
        const angle = elapsed * rotationSpeed + i * 0.1;
        const radius = 0.4 + Math.sin(elapsed + i) * 0.2 + elapsed * expansionRate * 0.1;
        
        positions.array[i3] = radius * Math.cos(angle);
        positions.array[i3 + 1] += velocities.array[i3 + 1] * 0.016;
        positions.array[i3 + 2] = radius * Math.sin(angle);
      }
      
      // Professional fade out particles over time with smooth easing
      if (colors && progress > 0.6) {
        const fadeProgress = (progress - 0.6) / 0.4; // Start fade at 60% progress
        // Professional ease-out cubic curve
        const easedProgress = 1 - Math.pow(1 - fadeProgress, 3);
        const alpha = 1.0 - easedProgress;
        // Smooth color dimming with professional easing
        colors.array[i3] *= alpha;
        colors.array[i3 + 1] *= alpha;
        colors.array[i3 + 2] *= alpha;
      }
    }
    
    positions.needsUpdate = true;
    if (velocities) velocities.needsUpdate = true;
    if (colors) colors.needsUpdate = true;
  }

  public removeEffect(effectId: string): void {
    const effect = this.activeEffects.get(effectId);
    if (effect) {
      this.scene.remove(effect);
      this.activeEffects.delete(effectId);
      this.animatedEffects.delete(effectId); // Also remove from animation
      
      // Dispose of geometries and materials
      effect.traverse((child) => {
        if (child instanceof THREE.Mesh || child instanceof THREE.Points) {
          child.geometry?.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach(mat => mat.dispose());
          } else {
            child.material?.dispose();
          }
        }
      });
    }
  }

  public setQuality(quality: EffectQuality): void {
    this.effectQuality = quality;
  }

  /**
   * Start professional fade-out animation
   */
  private startFadeOut(effectId: string, duration: number = 2.0): void {
    const effect = this.activeEffects.get(effectId);
    if (!effect) return;
    
    // Store original opacity for smooth fade
    let originalOpacity = 1.0;
    effect.traverse((child) => {
      if (child instanceof THREE.Points || child instanceof THREE.Mesh) {
        const material = child.material as THREE.Material;
        if (material && 'opacity' in material) {
          originalOpacity = (material as any).opacity || 1.0;
        }
      }
    });
    
    this.fadeOutEffects.set(effectId, {
      effect,
      startTime: Date.now(),
      duration: duration * 1000, // Convert to milliseconds
      originalOpacity
    });
  }
  
  /**
   * Update fade-out animations with professional easing
   */
  private updateFadeOutAnimations(): void {
    const currentTime = Date.now();
    
    for (const [effectId, fadeData] of this.fadeOutEffects.entries()) {
      const elapsed = currentTime - fadeData.startTime;
      const progress = Math.min(elapsed / fadeData.duration, 1.0);
      
      if (progress >= 1.0) {
        // Fade complete - remove effect
        this.removeEffect(effectId);
        this.fadeOutEffects.delete(effectId);
        continue;
      }
      
      // Professional easing curve (ease-out cubic with slight bounce)
      const easedProgress = 1 - Math.pow(1 - progress, 3);
      const currentOpacity = fadeData.originalOpacity * (1 - easedProgress);
      
      // Apply fade to all materials in the effect
      fadeData.effect.traverse((child) => {
        if (child instanceof THREE.Points || child instanceof THREE.Mesh) {
          const material = child.material as THREE.Material;
          if (material && 'opacity' in material) {
            (material as any).opacity = currentOpacity;
          }
          if (Array.isArray(child.material)) {
            child.material.forEach((mat: any) => {
              if (mat.opacity !== undefined) {
                mat.opacity = currentOpacity;
              }
            });
          }
        }
      });
    }
  }

  public dispose(): void {
    // Clear fade-out animations
    this.fadeOutEffects.clear();
    
    // Clean up all active effects
    for (const [id] of this.activeEffects) {
      this.removeEffect(id);
    }
    
    // Clean up damage text pool
    this.damageTextPool.forEach(text => {
      this.scene.remove(text);
      text.dispose();
    });
    this.damageTextPool.length = 0;
    
    this.activeDamageTexts.forEach(text => {
      this.scene.remove(text);
      text.dispose();
    });
    this.activeDamageTexts.length = 0;
  }
}
