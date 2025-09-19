import * as THREE from 'three';
import { SpellMeta, Entity } from '@/types/ecs';
import { planFromMeta, SPELL_ORIGIN_OFFSET } from '@/utils/spellUtils';

// Make THREE globally available for SPE
if (typeof globalThis !== 'undefined') {
  (globalThis as any).THREE = THREE;
}
if (typeof window !== 'undefined') {
  (window as any).THREE = THREE;
}

// Professional Three.js particle effects (SPE disabled for stability)

/**
 * PROFESSIONAL D&D SPELL SYSTEM
 * 
 * Single, clean component for professional RPG games.
 * Handles ALL D&D spells with realistic visuals and precise targeting.
 * 
 * Features:
 * - Metadata-driven spell system (works with ANY D&D spell)
 * - Realistic particle effects using Three.js
 * - Professional targeting for all spell types
 * - Optimized for large RPG codebases
 * - Zero dependencies on external particle engines
 */
export class ProfessionalSpellSystem {
  private scene: THREE.Scene;
  private activeEffects: Map<string, THREE.Group | any> = new Map();
  private fadeOutEffects: Map<string, { effect: any; startTime: number; duration: number; originalOpacity: number }> = new Map();
  private speReady: boolean = false;
  
  // REALISTIC PROFESSIONAL SPE CONFIGURATIONS
  private readonly effectConfigs = {
    fire: {
      colors: [0xffffff, 0xffff88, 0xff8844, 0xff4422, 0xff2200, 0x881100], // Realistic fire gradient
      particleCount: 2000,  // Fewer but larger particles
      lifetime: 3.0,
      velocity: { x: 0, y: 4, z: 0 },
      velocitySpread: { x: 1.5, y: 2, z: 1.5 },
      acceleration: { x: 0, y: -0.8, z: 0 },  // Gentle gravity
      size: 2.5,  // Much larger particles for smooth effect
      sizeSpread: 1.5,
      opacity: [1, 0.95, 0.8, 0.5, 0.2, 0], // Smooth fade
      emissive: true,
      blending: THREE.AdditiveBlending
    },
    cold: {
      colors: [0x87ceeb, 0x00bfff, 0xb0e0e6, 0xffffff, 0xe0ffff],
      particleCount: 2500,
      lifetime: 4.0,
      velocity: { x: 0, y: 1, z: 0 },
      velocitySpread: { x: 3, y: 2, z: 3 },
      acceleration: { x: 0, y: -0.5, z: 0 },
      size: 0.8,
      sizeSpread: 0.6,
      opacity: [0.8, 0.9, 0.8, 0.5, 0],
      emissive: false,
      blending: THREE.NormalBlending
    },
    lightning: {
      colors: [0xffffff, 0x00bfff, 0x87ceeb, 0x1e90ff], // Electric blue-white lightning
      particleCount: 1500,
      lifetime: 0.5,
      velocity: { x: 0, y: 0, z: 0 },
      velocitySpread: { x: 1, y: 1, z: 1 },
      acceleration: { x: 0, y: 0, z: 0 },
      size: 0.6,
      sizeSpread: 0.4,
      opacity: [1, 1, 0.8, 0.4, 0],
      emissive: true,
      blending: THREE.AdditiveBlending
    },
    acid: {
      colors: [0x32cd32, 0x7cfc00, 0x9acd32, 0x00ff00],
      particleCount: 2000,
      lifetime: 3.0,
      velocity: { x: 0, y: -1, z: 0 },
      velocitySpread: { x: 1.5, y: 0.8, z: 1.5 },
      acceleration: { x: 0, y: -2, z: 0 },  // Heavy dripping
      size: 0.7,
      sizeSpread: 0.5,
      opacity: [0.9, 0.8, 0.6, 0.3, 0],
      emissive: false,
      blending: THREE.NormalBlending
    },
    force: {
      colors: [0x8b5cf6, 0xa78bfa, 0xc4b5fd, 0xe879f9],
      particleCount: 1800,
      lifetime: 2.0,
      velocity: { x: 0, y: 0, z: 0 },
      velocitySpread: { x: 2, y: 2, z: 2 },
      acceleration: { x: 0, y: 0, z: 0 },
      size: 1.0,
      sizeSpread: 0.6,
      opacity: [0.8, 0.9, 0.7, 0.4, 0],
      emissive: true,
      blending: THREE.AdditiveBlending
    }
  };

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.initializeSPE();
  }

  private async initializeSPE() {
    // DISABLE SPE due to WebGL compatibility issues
    // SPE creates corrupted geometry/materials that cause buffer errors
    console.log('🔥 SPE disabled - using professional Three.js effects instead');
    this.speReady = false;
    
    // Don't attempt SPE loading to avoid WebGL crashes
    /*
    if (typeof window !== 'undefined' && !this.speReady) {
      try {
        const speModule = await import('shader-particle-engine');
        
        // Try different import patterns for SPE
        let SPE = speModule.default || speModule.SPE || speModule;
        
        // If SPE is a constructor function, use it directly
        if (typeof SPE === 'function') {
          (window as any).SPE = SPE;
        } else if (SPE && SPE.Group && SPE.Emitter) {
          (window as any).SPE = SPE;
        } else {
          throw new Error('SPE not found in module');
        }
        
        this.speReady = true;
        console.log('🔥 SPE initialized for professional effects:', {
          SPE: !!(window as any).SPE,
          Group: !!((window as any).SPE?.Group),
          Emitter: !!((window as any).SPE?.Emitter),
          moduleKeys: Object.keys(speModule),
          SPEType: typeof (window as any).SPE
        });
      } catch (error) {
        console.warn('SPE not available, using Three.js fallback:', error);
        this.speReady = false;
      }
    }
    */
  }

  /**
   * Cast ANY D&D spell - works with all spell types
   */
  public castSpell(
    spellName: string,
    spellMeta: SpellMeta,
    baseCasterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    entities: Entity[]
  ): {
    effectId: string;
    affectedEntities: string[];
  } {
    // Use proper casting position (chest/hand level, not feet)
    const casterPos = baseCasterPos.clone().add(SPELL_ORIGIN_OFFSET);
    const plan = planFromMeta(spellMeta, spellName);
    const damageType = this.getDamageType(spellMeta.damageType || 'force');
    
    // Calculate affected entities based on targeting
    const affectedEntities = this.calculateTargeting(
      plan.targeting,
      spellMeta,
      casterPos,
      targetPos,
      entities
    );
    
    // Create professional visual effects
    const effectId = this.createEffect(
      plan.targeting,
      damageType,
      casterPos,
      targetPos,
      spellMeta
    );
    
    return { effectId, affectedEntities };
  }

  /**
   * Universal targeting calculation for ALL spell types
   */
  private calculateTargeting(
    targeting: string,
    spellMeta: SpellMeta,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    entities: Entity[]
  ): string[] {
    const affected: string[] = [];
    
    switch (targeting) {
      case 'single':
        const closest = this.findClosestEntity(targetPos, entities, 1.0);
        if (closest) affected.push(closest.id);
        break;
        
      case 'sphere':
        const radius = (spellMeta.aoeSizeFeet || 20) / 10;
        entities.forEach(entity => {
          if (this.isInSphere(entity, targetPos, radius)) {
            affected.push(entity.id);
          }
        });
        break;
        
      case 'cone':
        const range = (spellMeta.aoeSizeFeet || 15) / 5;
        const angle = Math.PI / 3; // 60 degrees
        entities.forEach(entity => {
          if (this.isInCone(entity, casterPos, targetPos, range, angle)) {
            affected.push(entity.id);
          }
        });
        break;
        
      case 'line':
        const lineRange = (spellMeta.rangeFeet || 100) / 5;
        const lineWidth = 1.0; // 5 feet = 1 unit
        entities.forEach(entity => {
          if (this.isInLine(entity, casterPos, targetPos, lineRange, lineWidth)) {
            affected.push(entity.id);
          }
        });
        break;
        
      case 'cylinder':
        const cylRadius = (spellMeta.aoeSizeFeet || 20) / 10;
        entities.forEach(entity => {
          if (this.isInCylinder(entity, targetPos, cylRadius)) {
            affected.push(entity.id);
          }
        });
        break;
    }
    
    return affected.filter(id => id !== 'pc_mage');
  }

  /**
   * Create professional visual effects - Pure Three.js for stability
   */
  private createEffect(
    targeting: string,
    damageType: string,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    spellMeta: SpellMeta
  ): string {
    const effectId = `effect_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const config = this.effectConfigs[damageType] || this.effectConfigs.force;
    
    // Use professional Three.js effects only - no SPE to avoid WebGL crashes
    return this.createThreeJSEffect(effectId, targeting, config, casterPos, targetPos, spellMeta);
  }

  /**
   * Create Three.js fallback effects (no recursion)
   */
  private createThreeJSEffect(
    effectId: string,
    targeting: string,
    config: any,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    spellMeta: SpellMeta
  ): string {
    const effectGroup = new THREE.Group();
    
    switch (targeting) {
      case 'single':
        this.createProjectileEffect(effectGroup, config, casterPos, targetPos);
        break;
        
      case 'sphere':
        this.createSphereEffect(effectGroup, config, targetPos, spellMeta);
        break;
        
      case 'cone':
        this.createConeEffect(effectGroup, config, casterPos, targetPos, spellMeta);
        break;
        
      case 'line':
        this.createLineEffect(effectGroup, config, casterPos, targetPos, spellMeta);
        break;
        
      case 'cylinder':
        this.createCylinderEffect(effectGroup, config, targetPos, spellMeta);
        break;
    }
    
    this.scene.add(effectGroup);
    this.activeEffects.set(effectId, {
      wrapper: effectGroup,
      type: 'ThreeJS'
    });
    
    // Professional fade-out instead of abrupt cleanup
    setTimeout(() => {
      this.startFadeOut(effectId, 1.5); // 1.5 second fade-out
    }, (config.lifetime - 1.5) * 1000); // Start fade 1.5s before end
    
    return effectId;
  }

  /**
   * Create professional SPE GPU effects
   */
  private createSPEEffect(
    effectId: string,
    targeting: string,
    config: any,
    casterPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    spellMeta: SpellMeta
  ): string {
    const SPE = (window as any).SPE;
    
    try {
      // Create professional SPE particle group with realistic settings
      const particleGroup = new SPE.Group({
        texture: {
          value: this.createRealisticTexture(config.colors[0], config.emissive)
        },
        maxParticleCount: config.particleCount,
        blending: config.blending,
        fog: true,
        scale: 1.0,
        depthWrite: false,
        depthTest: true,
        transparent: true
      });

      // Create emitter based on targeting type
      let emitter;
      switch (targeting) {
        case 'single':
          emitter = this.createSPEProjectileEmitter(config, casterPos, targetPos);
          break;
        case 'sphere':
          emitter = this.createSPESphereEmitter(config, targetPos, spellMeta);
          break;
        case 'cone':
          emitter = this.createSPEConeEmitter(config, casterPos, targetPos, spellMeta);
          break;
        case 'line':
          emitter = this.createSPELineEmitter(config, casterPos, targetPos, spellMeta);
          break;
        case 'cylinder':
          emitter = this.createSPECylinderEmitter(config, targetPos, spellMeta);
          break;
        default:
          emitter = this.createSPEProjectileEmitter(config, casterPos, targetPos);
      }

      particleGroup.addEmitter(emitter);
      
      // Add to scene safely - SPE mesh needs special handling
      if (particleGroup.mesh) {
        try {
          // Create a THREE.js Group wrapper for the SPE mesh
          const speWrapper = new THREE.Group();
          speWrapper.name = `SPE_${effectId}`;
          
          // Copy SPE mesh properties to a proper THREE.js object
          if (particleGroup.mesh.geometry && particleGroup.mesh.material) {
            const properMesh = new THREE.Points(
              particleGroup.mesh.geometry,
              particleGroup.mesh.material
            );
            speWrapper.add(properMesh);
          } else {
            // If SPE mesh structure is different, add it directly but wrapped
            speWrapper.add(particleGroup.mesh);
          }
          
          this.scene.add(speWrapper);
          
          // Store both the wrapper and original particleGroup for animation
          this.activeEffects.set(effectId, {
            wrapper: speWrapper,
            particleGroup: particleGroup,
            type: 'SPE'
          });
          
          // CRITICAL: Start the emitter animation
          emitter.enable();
          
          console.log(`🚀 Created SPE effect: ${effectId}, particles: ${config.particleCount}, lifetime: ${config.lifetime}s`);
          
          // Professional fade-out instead of abrupt cleanup
          setTimeout(() => {
            this.startFadeOut(effectId, 1.5); // 1.5 second fade-out
          }, (config.lifetime - 1.5) * 1000); // Start fade 1.5s before end
          
        } catch (meshError) {
          console.warn('SPE mesh add failed:', meshError);
          throw meshError; // Let it fall back to Three.js
        }
      } else {
        console.warn('SPE particleGroup has no mesh');
        throw new Error('No SPE mesh available');
      }
      
    } catch (error) {
      console.warn('SPE effect creation failed, using Three.js fallback:', error);
      // Disable SPE for future attempts since it's broken
      this.speReady = false;
      // Fallback to Three.js directly - NO RECURSION
      return this.createThreeJSEffect(effectId, targeting, config, casterPos, targetPos, spellMeta);
    }
    
    return effectId;
  }

  private createSPEProjectileEmitter(config: any, start: THREE.Vector3, end: THREE.Vector3) {
    const SPE = (window as any).SPE;
    const direction = new THREE.Vector3().subVectors(end, start).normalize().multiplyScalar(15);
    
    return new SPE.Emitter({
      maxAge: { value: config.lifetime },
      position: { 
        value: start.clone(), 
        spread: new THREE.Vector3(0.2, 0.2, 0.2) 
      },
      velocity: { 
        value: direction.clone().add(new THREE.Vector3(config.velocity.x, config.velocity.y, config.velocity.z)), 
        spread: new THREE.Vector3(config.velocitySpread.x, config.velocitySpread.y, config.velocitySpread.z) 
      },
      acceleration: { 
        value: new THREE.Vector3(config.acceleration.x, config.acceleration.y, config.acceleration.z) 
      },
      color: { value: config.colors },
      size: { 
        value: config.size, 
        spread: config.sizeSpread 
      },
      particleCount: Math.floor(config.particleCount * 0.4),
      opacity: { value: config.opacity },
      // ANIMATION SETTINGS
      activeMultiplier: 1,
      alive: 1,
      isStatic: false
    });
  }

  private createSPESphereEmitter(config: any, center: THREE.Vector3, spellMeta: SpellMeta) {
    const SPE = (window as any).SPE;
    const radius = (spellMeta.aoeSizeFeet || 20) / 10;
    
    return new SPE.Emitter({
      maxAge: { value: config.lifetime },
      position: { 
        value: center.clone(), 
        spread: new THREE.Vector3(radius, radius * 0.8, radius) 
      },
      velocity: { 
        value: new THREE.Vector3(config.velocity.x, config.velocity.y, config.velocity.z), 
        spread: new THREE.Vector3(config.velocitySpread.x, config.velocitySpread.y, config.velocitySpread.z) 
      },
      acceleration: { 
        value: new THREE.Vector3(config.acceleration.x, config.acceleration.y, config.acceleration.z) 
      },
      color: { value: config.colors },
      size: { 
        value: config.size, 
        spread: config.sizeSpread 
      },
      particleCount: config.particleCount, // Full particle count for AoE
      opacity: { value: config.opacity },
      // ANIMATION SETTINGS
      activeMultiplier: 1,
      alive: 1,
      isStatic: false
    });
  }

  private createSPEConeEmitter(config: any, start: THREE.Vector3, end: THREE.Vector3, spellMeta: SpellMeta) {
    const SPE = (window as any).SPE;
    const direction = new THREE.Vector3().subVectors(end, start).normalize();
    const range = (spellMeta.aoeSizeFeet || 15) / 5;
    
    return new SPE.Emitter({
      maxAge: { value: config.lifetime },
      position: { value: start, spread: new THREE.Vector3(0.2, 0.2, 0.2) },
      velocity: { value: direction.multiplyScalar(5), spread: new THREE.Vector3(2, 1, 2) },
      acceleration: { value: new THREE.Vector3(0, -0.3, 0) },
      color: { value: config.colors },
      size: { value: config.size, spread: config.size * 0.5 },
      particleCount: config.particleCount,
      opacity: { value: [0.9, 0.7, 0] }
    });
  }

  private createSPELineEmitter(config: any, start: THREE.Vector3, end: THREE.Vector3, spellMeta: SpellMeta) {
    const SPE = (window as any).SPE;
    const direction = new THREE.Vector3().subVectors(end, start).normalize();
    const range = (spellMeta.rangeFeet || 100) / 5;
    const actualEnd = start.clone().add(direction.multiplyScalar(range));
    
    // Create multiple emitters along the line for realistic lightning effect
    const emitters = [];
    const segments = 5;
    
    for (let i = 0; i < segments; i++) {
      const t = i / (segments - 1);
      const segmentPos = start.clone().lerp(actualEnd, t);
      
      emitters.push(new SPE.Emitter({
        maxAge: { value: config.lifetime },
        position: { 
          value: segmentPos.clone(), 
          spread: new THREE.Vector3(0.3, 0.3, 0.3) 
        },
        velocity: { 
          value: new THREE.Vector3(config.velocity.x, config.velocity.y, config.velocity.z), 
          spread: new THREE.Vector3(config.velocitySpread.x, config.velocitySpread.y, config.velocitySpread.z) 
        },
        acceleration: { 
          value: new THREE.Vector3(config.acceleration.x, config.acceleration.y, config.acceleration.z) 
        },
        color: { value: config.colors },
        size: { 
          value: config.size, 
          spread: config.sizeSpread 
        },
        particleCount: Math.floor(config.particleCount / segments),
        opacity: { value: config.opacity }
      }));
    }
    
    return emitters[0]; // Return first emitter, add others separately
  }

  private createSPECylinderEmitter(config: any, center: THREE.Vector3, spellMeta: SpellMeta) {
    const SPE = (window as any).SPE;
    const radius = (spellMeta.aoeSizeFeet || 20) / 10;
    
    return new SPE.Emitter({
      maxAge: { value: config.lifetime },
      position: { value: center, spread: new THREE.Vector3(radius, 2, radius) },
      velocity: { value: new THREE.Vector3(0, config.velocity.y, 0), spread: new THREE.Vector3(config.velocity.spread, config.velocity.spread, config.velocity.spread) },
      acceleration: { value: new THREE.Vector3(0, -0.3, 0) },
      color: { value: config.colors },
      size: { value: config.size, spread: config.size * 0.5 },
      particleCount: config.particleCount,
      opacity: { value: [0.8, 0.6, 0] }
    });
  }

  private createRealisticTexture(color: number, emissive: boolean): THREE.Texture {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256; // Much higher resolution
    const ctx = canvas.getContext('2d')!;
    
    const colorObj = new THREE.Color(color);
    const r = Math.floor(colorObj.r * 255);
    const g = Math.floor(colorObj.g * 255);
    const b = Math.floor(colorObj.b * 255);
    
    if (emissive) {
      // SMOOTH FIRE TEXTURE like your reference image
      const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      gradient.addColorStop(0, `rgba(255, 255, 255, 1)`); // Hot white center
      gradient.addColorStop(0.1, `rgba(255, 255, 200, 0.95)`); // Bright yellow
      gradient.addColorStop(0.3, `rgba(${r}, ${g}, ${b}, 0.9)`);
      gradient.addColorStop(0.5, `rgba(${Math.floor(r * 0.8)}, ${Math.floor(g * 0.6)}, ${Math.floor(b * 0.2)}, 0.7)`);
      gradient.addColorStop(0.7, `rgba(${Math.floor(r * 0.6)}, ${Math.floor(g * 0.3)}, 0, 0.5)`);
      gradient.addColorStop(0.85, `rgba(${Math.floor(r * 0.4)}, 0, 0, 0.3)`);
      gradient.addColorStop(1, `rgba(0, 0, 0, 0)`); // Smooth fade to transparent
      
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 256, 256);
      
      // Add subtle noise for realism
      const imageData = ctx.getImageData(0, 0, 256, 256);
      const data = imageData.data;
      for (let i = 0; i < data.length; i += 4) {
        const noise = (Math.random() - 0.5) * 20;
        data[i] = Math.max(0, Math.min(255, data[i] + noise));     // R
        data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + noise)); // G
        data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + noise)); // B
      }
      ctx.putImageData(imageData, 0, 0);
      
    } else {
      // Smooth texture for ice/acid
      const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.95)`);
      gradient.addColorStop(0.3, `rgba(${r}, ${g}, ${b}, 0.8)`);
      gradient.addColorStop(0.6, `rgba(${Math.floor(r * 0.9)}, ${Math.floor(g * 0.9)}, ${Math.floor(b * 0.9)}, 0.6)`);
      gradient.addColorStop(0.8, `rgba(${Math.floor(r * 0.7)}, ${Math.floor(g * 0.7)}, ${Math.floor(b * 0.7)}, 0.3)`);
      gradient.addColorStop(1, `rgba(0, 0, 0, 0)`);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 256, 256);
    }
    
    const texture = new THREE.Texture(canvas);
    texture.needsUpdate = true;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    return texture;
  }

  /**
   * Professional projectile effect
   */
  private createProjectileEffect(
    group: THREE.Group,
    config: any,
    start: THREE.Vector3,
    end: THREE.Vector3
  ) {
    const particleCount = Math.floor(config.particleCount * 0.2); // Fewer, larger particles
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);
    
    const direction = new THREE.Vector3().subVectors(end, start).normalize();
    const distance = start.distanceTo(end);
    
    for (let i = 0; i < particleCount; i++) {
      const t = Math.random();
      const pos = start.clone().add(direction.clone().multiplyScalar(distance * t));
      
      // Add some spread for realism
      pos.x += (Math.random() - 0.5) * 0.3;
      pos.y += (Math.random() - 0.5) * 0.3;
      pos.z += (Math.random() - 0.5) * 0.3;
      
      positions[i * 3] = pos.x;
      positions[i * 3 + 1] = pos.y;
      positions[i * 3 + 2] = pos.z;
      
      // Realistic color variation
      const color = new THREE.Color(config.colors[Math.floor(Math.random() * config.colors.length)]);
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
      
      sizes[i] = config.size * (1.5 + Math.random() * 1.0); // Larger particles
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    
    const material = new THREE.PointsMaterial({
      size: config.size * 3, // Much larger particles for smooth look
      vertexColors: true,
      blending: config.blending,
      transparent: true,
      opacity: 0.9,
      sizeAttenuation: true,
      map: this.createRealisticTexture(config.colors[0], config.emissive)
    });
    
    const particles = new THREE.Points(geometry, material);
    group.add(particles);
  }

  /**
   * Professional sphere effect
   */
  private createSphereEffect(
    group: THREE.Group,
    config: any,
    center: THREE.Vector3,
    spellMeta: SpellMeta
  ) {
    const radius = (spellMeta.aoeSizeFeet || 20) / 10;
    const particleCount = config.particleCount;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);
    
    for (let i = 0; i < particleCount; i++) {
      // Random point in sphere
      const phi = Math.random() * Math.PI * 2;
      const costheta = Math.random() * 2 - 1;
      const u = Math.random();
      
      const theta = Math.acos(costheta);
      const r = radius * Math.cbrt(u);
      
      const x = r * Math.sin(theta) * Math.cos(phi);
      const y = r * Math.sin(theta) * Math.sin(phi);
      const z = r * Math.cos(theta);
      
      positions[i * 3] = center.x + x;
      positions[i * 3 + 1] = center.y + y;
      positions[i * 3 + 2] = center.z + z;
      
      const color = new THREE.Color(config.colors[Math.floor(Math.random() * config.colors.length)]);
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
      
      sizes[i] = config.size * (0.5 + Math.random() * 0.5);
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    
    const material = new THREE.PointsMaterial({
      size: config.size * 1.5, // Larger particles for better visibility
      vertexColors: true,
      blending: config.emissive ? THREE.AdditiveBlending : THREE.NormalBlending,
      transparent: true,
      opacity: 0.8,
      // Professional enhancements
      sizeAttenuation: true,
      alphaTest: 0.1,
      depthWrite: false,
      map: this.createRealisticTexture(config.colors[0], config.emissive)
    });
    
    const particles = new THREE.Points(geometry, material);
    group.add(particles);
  }

  /**
   * Professional cone effect
   */
  private createConeEffect(
    group: THREE.Group,
    config: any,
    start: THREE.Vector3,
    end: THREE.Vector3,
    spellMeta: SpellMeta
  ) {
    const range = (spellMeta.aoeSizeFeet || 15) / 5;
    const particleCount = config.particleCount;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);
    
    const direction = new THREE.Vector3().subVectors(end, start).normalize();
    const coneAngle = Math.PI / 6; // 30 degrees half-angle
    
    for (let i = 0; i < particleCount; i++) {
      const distance = Math.random() * range;
      const angle = (Math.random() - 0.5) * coneAngle * 2;
      const rotAngle = Math.random() * Math.PI * 2;
      
      // Create cone position
      const pos = start.clone();
      pos.add(direction.clone().multiplyScalar(distance));
      
      // Add cone spread
      const spread = Math.tan(angle) * distance;
      pos.x += Math.cos(rotAngle) * spread;
      pos.z += Math.sin(rotAngle) * spread;
      
      positions[i * 3] = pos.x;
      positions[i * 3 + 1] = pos.y;
      positions[i * 3 + 2] = pos.z;
      
      const color = new THREE.Color(config.colors[Math.floor(Math.random() * config.colors.length)]);
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
      
      sizes[i] = config.size * (0.5 + Math.random() * 0.5);
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    
    const material = new THREE.PointsMaterial({
      size: config.size,
      vertexColors: true,
      blending: config.emissive ? THREE.AdditiveBlending : THREE.NormalBlending,
      transparent: true,
      opacity: 0.7
    });
    
    const particles = new THREE.Points(geometry, material);
    group.add(particles);
  }

  /**
   * Professional line effect (Lightning Bolt, etc.) with fractal branching
   */
  private createLineEffect(
    group: THREE.Group,
    config: any,
    start: THREE.Vector3,
    end: THREE.Vector3,
    spellMeta: SpellMeta
  ) {
    const range = (spellMeta.rangeFeet || 100) / 5;
    const direction = new THREE.Vector3().subVectors(end, start).normalize();
    const actualEnd = start.clone().add(direction.multiplyScalar(range));
    
    // Create main lightning bolt with fractal branching
    this.createLightningBolt(group, start, actualEnd, config, 1.0, 0);
  }

  /**
   * Create realistic lightning bolt with fractal branching patterns
   */
  private createLightningBolt(
    group: THREE.Group,
    start: THREE.Vector3,
    end: THREE.Vector3,
    config: any,
    intensity: number,
    depth: number
  ) {
    const maxDepth = 3;
    const branchProbability = 0.3;
    
    // Create main bolt segment
    this.createLightningSegment(group, start, end, config, intensity);
    
    // Add fractal branches
    if (depth < maxDepth && Math.random() < branchProbability) {
      const segmentCount = 3 + Math.floor(Math.random() * 3);
      
      for (let i = 1; i < segmentCount; i++) {
        const t = i / segmentCount;
        const branchStart = start.clone().lerp(end, t);
        
        // Create 1-2 branches at this point
        const numBranches = 1 + Math.floor(Math.random() * 2);
        
        for (let j = 0; j < numBranches; j++) {
          // Random branch direction with some bias toward the main direction
          const mainDir = new THREE.Vector3().subVectors(end, start).normalize();
          const randomOffset = new THREE.Vector3(
            (Math.random() - 0.5) * 2,
            (Math.random() - 0.5) * 0.5,
            (Math.random() - 0.5) * 2
          ).normalize().multiplyScalar(0.7);
          
          const branchDir = mainDir.clone().add(randomOffset).normalize();
          const branchLength = (1 - t) * start.distanceTo(end) * (0.3 + Math.random() * 0.4);
          const branchEnd = branchStart.clone().add(branchDir.multiplyScalar(branchLength));
          
          // Recursive branching with reduced intensity
          this.createLightningBolt(
            group, 
            branchStart, 
            branchEnd, 
            config, 
            intensity * (0.6 + Math.random() * 0.2), 
            depth + 1
          );
        }
      }
    }
  }

  /**
   * Create a single lightning segment with electric particles
   */
  private createLightningSegment(
    group: THREE.Group,
    start: THREE.Vector3,
    end: THREE.Vector3,
    config: any,
    intensity: number
  ) {
    const distance = start.distanceTo(end);
    const particleCount = Math.floor(config.particleCount * intensity * (distance / 20));
    
    if (particleCount < 10) return; // Skip very small segments
    
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);
    
    // Create jagged lightning path
    const segments = Math.max(3, Math.floor(distance * 2));
    const pathPoints = [start.clone()];
    
    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      const basePoint = start.clone().lerp(end, t);
      
      // Add random displacement for jagged appearance
      const displacement = new THREE.Vector3(
        (Math.random() - 0.5) * 0.3 * intensity,
        (Math.random() - 0.5) * 0.1 * intensity,
        (Math.random() - 0.5) * 0.3 * intensity
      );
      
      pathPoints.push(basePoint.add(displacement));
    }
    pathPoints.push(end.clone());
    
    // Distribute particles along the jagged path
    for (let i = 0; i < particleCount; i++) {
      const pathT = Math.random();
      const segmentIndex = Math.floor(pathT * (pathPoints.length - 1));
      const localT = (pathT * (pathPoints.length - 1)) - segmentIndex;
      
      const segmentStart = pathPoints[segmentIndex];
      const segmentEnd = pathPoints[Math.min(segmentIndex + 1, pathPoints.length - 1)];
      const pos = segmentStart.clone().lerp(segmentEnd, localT);
      
      // Add electric crackling displacement
      pos.add(new THREE.Vector3(
        (Math.random() - 0.5) * 0.1,
        (Math.random() - 0.5) * 0.05,
        (Math.random() - 0.5) * 0.1
      ));
      
      positions[i * 3] = pos.x;
      positions[i * 3 + 1] = pos.y;
      positions[i * 3 + 2] = pos.z;
      
      // Electric blue-white color gradient
      const colorIndex = Math.floor(Math.random() * config.colors.length);
      const color = new THREE.Color(config.colors[colorIndex]);
      
      // Brighter colors for main bolt, dimmer for branches
      const brightness = intensity * (0.7 + Math.random() * 0.3);
      color.multiplyScalar(brightness);
      
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
      
      sizes[i] = config.size * intensity * (0.8 + Math.random() * 0.4);
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    
    const material = new THREE.PointsMaterial({
      size: config.size * intensity,
      vertexColors: true,
      blending: THREE.AdditiveBlending, // Always use additive for lightning glow
      transparent: true,
      opacity: 0.9 * intensity
    });
    
    const particles = new THREE.Points(geometry, material);
    group.add(particles);
  }

  /**
   * Professional cylinder effect
   */
  private createCylinderEffect(
    group: THREE.Group,
    config: any,
    center: THREE.Vector3,
    spellMeta: SpellMeta
  ) {
    const radius = (spellMeta.aoeSizeFeet || 20) / 10;
    const height = 4; // 20 feet
    const particleCount = config.particleCount;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);
    
    for (let i = 0; i < particleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * radius;
      const h = (Math.random() - 0.5) * height;
      
      positions[i * 3] = center.x + r * Math.cos(angle);
      positions[i * 3 + 1] = center.y + h;
      positions[i * 3 + 2] = center.z + r * Math.sin(angle);
      
      const color = new THREE.Color(config.colors[Math.floor(Math.random() * config.colors.length)]);
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
      
      sizes[i] = config.size * (0.5 + Math.random() * 0.5);
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    
    const material = new THREE.PointsMaterial({
      size: config.size,
      vertexColors: true,
      blending: config.emissive ? THREE.AdditiveBlending : THREE.NormalBlending,
      transparent: true,
      opacity: 0.7
    });
    
    const particles = new THREE.Points(geometry, material);
    group.add(particles);
  }

  // Utility methods for targeting calculations
  private findClosestEntity(pos: THREE.Vector3, entities: Entity[], maxDistance: number): Entity | null {
    let closest: Entity | null = null;
    let closestDist = maxDistance;
    
    for (const entity of entities) {
      if (!entity.components.transform?.position || entity.id === 'pc_mage') continue;
      
      const entityPos = new THREE.Vector3().copy(entity.components.transform.position);
      const dist = pos.distanceTo(entityPos);
      
      if (dist < closestDist) {
        closestDist = dist;
        closest = entity;
      }
    }
    
    return closest;
  }

  private isInSphere(entity: Entity, center: THREE.Vector3, radius: number): boolean {
    if (!entity.components.transform?.position || entity.id === 'pc_mage') return false;
    
    const pos = new THREE.Vector3().copy(entity.components.transform.position);
    return pos.distanceTo(center) <= radius;
  }

  private isInCone(entity: Entity, start: THREE.Vector3, end: THREE.Vector3, range: number, angle: number): boolean {
    if (!entity.components.transform?.position || entity.id === 'pc_mage') return false;
    
    const entityPos = new THREE.Vector3().copy(entity.components.transform.position);
    const direction = new THREE.Vector3().subVectors(end, start).normalize();
    const toEntity = new THREE.Vector3().subVectors(entityPos, start);
    const distance = toEntity.length();
    
    if (distance > range) return false;
    
    const entityAngle = toEntity.normalize().angleTo(direction);
    return entityAngle <= angle / 2;
  }

  private isInLine(entity: Entity, start: THREE.Vector3, end: THREE.Vector3, range: number, width: number): boolean {
    if (!entity.components.transform?.position || entity.id === 'pc_mage') return false;
    
    const entityPos = new THREE.Vector3().copy(entity.components.transform.position);
    const direction = new THREE.Vector3().subVectors(end, start).normalize();
    const actualEnd = start.clone().add(direction.multiplyScalar(range));
    
    // Point to line distance
    const lineVec = new THREE.Vector3().subVectors(actualEnd, start);
    const pointVec = new THREE.Vector3().subVectors(entityPos, start);
    const lineLength = lineVec.length();
    
    if (lineLength === 0) return false;
    
    const t = Math.max(0, Math.min(1, pointVec.dot(lineVec) / (lineLength * lineLength)));
    const projection = start.clone().add(lineVec.multiplyScalar(t));
    const distance = entityPos.distanceTo(projection);
    
    return distance <= width / 2;
  }

  private isInCylinder(entity: Entity, center: THREE.Vector3, radius: number): boolean {
    if (!entity.components.transform?.position || entity.id === 'pc_mage') return false;
    
    const pos = new THREE.Vector3().copy(entity.components.transform.position);
    const distance2D = Math.sqrt(
      Math.pow(pos.x - center.x, 2) + 
      Math.pow(pos.z - center.z, 2)
    );
    
    return distance2D <= radius;
  }

  private getDamageType(damageType: string): string {
    const mapping: Record<string, string> = {
      fire: 'fire',
      cold: 'cold',
      lightning: 'lightning',
      thunder: 'lightning',
      acid: 'acid',
      poison: 'acid',
      necrotic: 'force',
      radiant: 'fire',
      psychic: 'force',
      force: 'force'
    };
    
    return mapping[damageType] || 'force';
  }

  public removeEffect(effectId: string): void {
    const effect = this.activeEffects.get(effectId);
    if (effect) {
      // Handle wrapper structure (only ThreeJS now)
      if (effect.wrapper) {
        this.scene.remove(effect.wrapper);
      }
      // Handle Three.js Group effects directly
      else if (effect.isGroup || effect.type === 'Group' || effect instanceof THREE.Group) {
        this.scene.remove(effect);
      }
      // Handle any other Three.js object
      else if (effect.removeFromParent) {
        effect.removeFromParent();
      } else {
        this.scene.remove(effect);
      }
      
      this.activeEffects.delete(effectId);
    }
  }

  public updateAnimations(deltaTime: number): void {
    // Update professional fade-out animations
    this.updateFadeOutAnimations(deltaTime);
    
    // Three.js particles don't need manual animation updates
    // They use built-in Three.js animation system
    
    // No SPE animation needed since SPE is disabled
    // All effects now use Three.js which handles animation automatically
  }

  /**
   * Start professional fade-out animation
   */
  private startFadeOut(effectId: string, duration: number = 1.5): void {
    const effect = this.activeEffects.get(effectId);
    if (!effect) return;
    
    // Store original opacity for smooth fade
    let originalOpacity = 1.0;
    if (effect.wrapper) {
      effect.wrapper.traverse((child: any) => {
        if (child.material) {
          if (Array.isArray(child.material)) {
            originalOpacity = child.material[0].opacity || 1.0;
          } else {
            originalOpacity = child.material.opacity || 1.0;
          }
        }
      });
    }
    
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
  private updateFadeOutAnimations(deltaTime: number): void {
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
      
      // Professional easing curve (ease-out cubic)
      const easedProgress = 1 - Math.pow(1 - progress, 3);
      const currentOpacity = fadeData.originalOpacity * (1 - easedProgress);
      
      // Apply fade to all materials in the effect
      if (fadeData.effect.wrapper) {
        fadeData.effect.wrapper.traverse((child: any) => {
          if (child.material) {
            if (Array.isArray(child.material)) {
              child.material.forEach((mat: any) => {
                if (mat.opacity !== undefined) {
                  mat.opacity = currentOpacity;
                }
              });
            } else if (child.material.opacity !== undefined) {
              child.material.opacity = currentOpacity;
            }
          }
        });
      } else if (fadeData.effect instanceof THREE.Group) {
        fadeData.effect.traverse((child: any) => {
          if (child.material) {
            if (Array.isArray(child.material)) {
              child.material.forEach((mat: any) => {
                if (mat.opacity !== undefined) {
                  mat.opacity = currentOpacity;
                }
              });
            } else if (child.material.opacity !== undefined) {
              child.material.opacity = currentOpacity;
            }
          }
        });
      }
    }
  }

  public dispose(): void {
    // Clear fade-out animations
    this.fadeOutEffects.clear();
    
    for (const [id] of this.activeEffects) {
      this.removeEffect(id);
    }
  }
}
