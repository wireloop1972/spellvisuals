import * as THREE from 'three';

export type SpellElement = 'fire' | 'ice' | 'lightning' | 'acid' | 'force';

export interface SimpleSpellConfig {
  type: 'projectile' | 'cone' | 'sphere' | 'aura' | 'line';
  element: SpellElement;
  startPosition: THREE.Vector3;
  endPosition?: THREE.Vector3;
  direction?: THREE.Vector3;
  particleCount: number;
  lifetime: number;
  speed: number;
}

export interface AnimatedParticle {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  life: number;
  maxLife: number;
  size: number;
  color: THREE.Color;
}

export interface SimpleAnimatedEffect {
  id: string;
  config: SimpleSpellConfig;
  particles: AnimatedParticle[];
  mesh: THREE.Points;
  startTime: number;
  emissionRate: number;
  lastEmission: number;
}

/**
 * SIMPLE ANIMATED SPELL SYSTEM
 * 
 * Working animation system with proper particle emission and movement
 * Features:
 * - Continuous particle emission
 * - Real-time particle updates
 * - Proper animation loops
 * - Element-specific behaviors
 */
export class SimpleAnimatedSpells {
  private scene: THREE.Scene;
  private clock: THREE.Clock;
  private activeEffects: Map<string, SimpleAnimatedEffect> = new Map();

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.clock = new THREE.Clock();
  }

  /**
   * Create animated spell effect
   */
  public createSpell(config: SimpleSpellConfig): string {
    const effectId = `simple_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Create initial particles array
    const particles: AnimatedParticle[] = [];
    
    // Create geometry and material
    const geometry = new THREE.BufferGeometry();
    const material = this.createMaterial(config.element);
    const mesh = new THREE.Points(geometry, material);
    
    // Adjust emission rate based on spell type
    let emissionRate = config.particleCount / config.lifetime; // Default particles per second
    if (config.type === 'cone') {
      // Cone spells emit particles faster over shorter duration to avoid lingering
      emissionRate = config.particleCount / (config.lifetime * 0.6); // Emit over 60% of lifetime
    }

    const effect: SimpleAnimatedEffect = {
      id: effectId,
      config,
      particles,
      mesh,
      startTime: this.clock.getElapsedTime(),
      emissionRate,
      lastEmission: 0
    };

    // Initialize with minimal particles to avoid static appearance
    this.emitParticles(effect, Math.min(config.particleCount * 0.05, 10)); // Start with 5% or max 10 particles
    this.updateGeometry(effect);

    this.scene.add(mesh);
    this.activeEffects.set(effectId, effect);

    return effectId;
  }

  /**
   * Update all animations - call this every frame
   */
  public updateAnimations(): void {
    const currentTime = this.clock.getElapsedTime();

    for (const [effectId, effect] of this.activeEffects.entries()) {
      const age = currentTime - effect.startTime;
      
      // Remove expired effects
      if (age > effect.config.lifetime) {
        this.removeEffect(effectId);
        continue;
      }

      // Emit new particles
      this.handleEmission(effect, currentTime);

      // Update existing particles
      this.updateParticles(effect, currentTime);

      // Update geometry
      this.updateGeometry(effect);
    }
  }

  /**
   * Handle particle emission
   */
  private handleEmission(effect: SimpleAnimatedEffect, currentTime: number): void {
    const timeSinceLastEmission = currentTime - effect.lastEmission;
    const particlesToEmit = Math.floor(effect.emissionRate * timeSinceLastEmission);

    if (particlesToEmit > 0) {
      this.emitParticles(effect, particlesToEmit);
      effect.lastEmission = currentTime;
    }
  }

  /**
   * Emit new particles
   */
  private emitParticles(effect: SimpleAnimatedEffect, count: number): void {
    const { config } = effect;

    for (let i = 0; i < count; i++) {
      const particle = this.createParticle(config);
      effect.particles.push(particle);
    }
  }

  /**
   * Create a single particle
   */
  private createParticle(config: SimpleSpellConfig): AnimatedParticle {
    const colors = this.getElementColors(config.element);
    const color = new THREE.Color(colors[Math.floor(Math.random() * colors.length)]);

    let position: THREE.Vector3;
    let velocity: THREE.Vector3;

    switch (config.type) {
      case 'projectile':
        position = config.startPosition.clone();
        if (config.endPosition) {
          const direction = new THREE.Vector3()
            .subVectors(config.endPosition, config.startPosition)
            .normalize();
          velocity = direction.multiplyScalar(config.speed);
        } else {
          velocity = new THREE.Vector3(config.speed, 0, 0);
        }
        // Add some spread
        velocity.add(new THREE.Vector3(
          (Math.random() - 0.5) * 2,
          (Math.random() - 0.5) * 2,
          (Math.random() - 0.5) * 2
        ));
        break;

      case 'cone':
        // Start particles AWAY from caster to avoid covering them
        const direction = config.direction || new THREE.Vector3(0, 0, 1);
        const coneHalfAngle = Math.PI / 6; // 30 degrees (half of 60 degree cone)
        const spreadAngle = (Math.random() - 0.5) * coneHalfAngle * 2; // ±30 degrees
        const rotationAngle = Math.random() * Math.PI * 2; // 0-360 degrees
        
        // Calculate world-space direction using trigonometry (CODE-BASED)
        const baseAngle = Math.atan2(direction.x, direction.z);
        const particleAngle = baseAngle + spreadAngle;
        
        // Start particles at a distance from caster (0.5 to 1.5 units away)
        const startDistance = 0.5 + Math.random() * 1.0;
        position = new THREE.Vector3(
          config.startPosition.x + Math.sin(particleAngle) * startDistance,
          config.startPosition.y + Math.random() * 0.3, // Some height variation
          config.startPosition.z + Math.cos(particleAngle) * startDistance
        );
        
        // Create velocity in the correct direction (faster initial speed)
        const initialSpeed = config.speed * (1.5 + Math.random() * 0.5); // 1.5x to 2x speed
        velocity = new THREE.Vector3(
          Math.sin(particleAngle) * initialSpeed,
          Math.random() * 0.5 * config.speed,
          Math.cos(particleAngle) * initialSpeed
        );
        
        // Add small random rotation for natural spread
        const spread = Math.tan(Math.abs(spreadAngle)) * 0.5;
        velocity.x += Math.cos(rotationAngle) * spread;
        velocity.z += Math.sin(rotationAngle) * spread;
        break;

      case 'line':
        // Lightning bolt - create particles along the entire line path
        if (config.endPosition) {
          const lineDirection = new THREE.Vector3()
            .subVectors(config.endPosition, config.startPosition)
            .normalize();
          
          // Distribute particles along the line with some randomness
          const t = Math.random(); // Random position along line
          position = config.startPosition.clone().lerp(config.endPosition, t);
          
          // Add electric crackling displacement
          position.add(new THREE.Vector3(
            (Math.random() - 0.5) * 0.3,
            (Math.random() - 0.5) * 0.1,
            (Math.random() - 0.5) * 0.3
          ));
          
          // Lightning particles have chaotic movement with general direction
          velocity = lineDirection.clone().multiplyScalar(config.speed * 0.3);
          velocity.add(new THREE.Vector3(
            (Math.random() - 0.5) * config.speed * 0.5,
            (Math.random() - 0.5) * config.speed * 0.2,
            (Math.random() - 0.5) * config.speed * 0.5
          ));
        } else {
          position = config.startPosition.clone();
          velocity = new THREE.Vector3(config.speed, 0, 0);
        }
        break;

      case 'sphere':
        position = config.startPosition.clone();
        // Random direction for explosion
        const spherePhi = Math.random() * Math.PI * 2;
        const sphereTheta = Math.random() * Math.PI;
        velocity = new THREE.Vector3(
          Math.sin(sphereTheta) * Math.cos(spherePhi),
          Math.cos(sphereTheta),
          Math.sin(sphereTheta) * Math.sin(spherePhi)
        ).multiplyScalar(config.speed);
        break;

      case 'aura':
        const auraAngle = Math.random() * Math.PI * 2;
        const auraRadius = 0.5 + Math.random() * 0.3;
        position = new THREE.Vector3(
          config.startPosition.x + auraRadius * Math.cos(auraAngle),
          config.startPosition.y + Math.random() * 2,
          config.startPosition.z + auraRadius * Math.sin(auraAngle)
        );
        velocity = new THREE.Vector3(
          -Math.sin(auraAngle) * 0.5,
          1 + Math.random() * 0.5,
          Math.cos(auraAngle) * 0.5
        );
        break;

      default:
        position = config.startPosition.clone();
        velocity = new THREE.Vector3(config.speed, 0, 0);
    }

    // Adjust lifetime based on spell type to avoid lingering
    let lifetimeMultiplier = 0.5 + Math.random() * 0.5; // Default
    if (config.type === 'cone') {
      // Cone particles should have shorter, more varied lifetimes
      lifetimeMultiplier = 0.3 + Math.random() * 0.4; // Shorter for cones
    }

    return {
      position,
      velocity,
      life: 0,
      maxLife: config.lifetime * lifetimeMultiplier,
      size: 0.08 + Math.random() * 0.15, // Slightly smaller particles
      color
    };
  }

  /**
   * Update all particles
   */
  private updateParticles(effect: SimpleAnimatedEffect, currentTime: number): void {
    const deltaTime = 1/60; // 60fps delta

    for (let i = effect.particles.length - 1; i >= 0; i--) {
      const particle = effect.particles[i];
      
      // Update particle life
      particle.life += deltaTime;
      
      // Remove dead particles
      if (particle.life >= particle.maxLife) {
        effect.particles.splice(i, 1);
        continue;
      }

      // Update position
      particle.position.add(particle.velocity.clone().multiplyScalar(deltaTime));

      // Apply gravity
      particle.velocity.y -= 2.0 * deltaTime;

      // Add element-specific behavior
      this.applyElementBehavior(particle, effect.config.element, deltaTime);
    }
  }

  /**
   * Apply element-specific particle behavior
   */
  private applyElementBehavior(particle: AnimatedParticle, element: SpellElement, deltaTime: number): void {
    switch (element) {
      case 'fire':
        // Fire rises and flickers
        particle.velocity.y += 1.0 * deltaTime;
        particle.position.x += Math.sin(particle.life * 10) * 0.02;
        break;
      
      case 'ice':
        // Ice moves fast initially then slows down, with slight downward drift
        particle.velocity.multiplyScalar(0.992); // Slightly faster slowdown
        particle.velocity.y -= 0.8 * deltaTime; // Less downward force (more horizontal)
        
        // Add slight crystalline shimmer movement
        particle.position.x += Math.sin(particle.life * 12) * 0.01;
        particle.position.z += Math.cos(particle.life * 10) * 0.01;
        break;
      
      case 'lightning':
        // Lightning crackles and branches - more dramatic movement
        particle.position.x += (Math.random() - 0.5) * 0.15;
        particle.position.z += (Math.random() - 0.5) * 0.15;
        particle.position.y += (Math.random() - 0.5) * 0.05;
        
        // Add electric pulsing effect
        particle.size *= (0.8 + Math.sin(particle.life * 20) * 0.3);
        break;
      
      case 'acid':
        // Acid bubbles
        particle.position.y += Math.sin(particle.life * 8) * 0.02;
        break;
    }
  }

  /**
   * Update particle geometry
   */
  private updateGeometry(effect: SimpleAnimatedEffect): void {
    const particleCount = effect.particles.length;
    
    if (particleCount === 0) return;

    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      const particle = effect.particles[i];
      const lifeRatio = particle.life / particle.maxLife;
      
      // Position
      positions[i * 3] = particle.position.x;
      positions[i * 3 + 1] = particle.position.y;
      positions[i * 3 + 2] = particle.position.z;
      
      // Dynamic alpha with quick fade-in and smooth fade-out
      let alpha;
      if (lifeRatio < 0.1) {
        // Quick fade-in for first 10% of life (eliminates static appearance)
        alpha = lifeRatio * 10; // 0 to 1 over first 10%
      } else if (lifeRatio > 0.7) {
        // Smooth fade-out for last 30% of life
        alpha = (1.0 - lifeRatio) / 0.3; // 1 to 0 over last 30%
      } else {
        // Full opacity in middle 60% of life
        alpha = 1.0;
      }
      
      // Color with dynamic fade
      colors[i * 3] = particle.color.r * alpha;
      colors[i * 3 + 1] = particle.color.g * alpha;
      colors[i * 3 + 2] = particle.color.b * alpha;
      
      // Size with dynamic fade (starts small, grows, then shrinks)
      let sizeMultiplier;
      if (lifeRatio < 0.2) {
        // Grow quickly for first 20% of life
        sizeMultiplier = lifeRatio * 5; // 0 to 1 over first 20%
      } else if (lifeRatio > 0.8) {
        // Shrink for last 20% of life
        sizeMultiplier = (1.0 - lifeRatio) * 5; // 1 to 0 over last 20%
      } else {
        // Full size in middle 60% of life
        sizeMultiplier = 1.0;
      }
      
      sizes[i] = particle.size * sizeMultiplier;
    }

    // Update geometry
    effect.mesh.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    effect.mesh.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    effect.mesh.geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    
    effect.mesh.geometry.attributes.position.needsUpdate = true;
    effect.mesh.geometry.attributes.color.needsUpdate = true;
    effect.mesh.geometry.attributes.size.needsUpdate = true;
  }

  /**
   * Create material for element
   */
  private createMaterial(element: SpellElement): THREE.PointsMaterial {
    const colors = this.getElementColors(element);
    const color = new THREE.Color(colors[0]);

    return new THREE.PointsMaterial({
      size: 0.15, // Smaller initial size
      vertexColors: true,
      transparent: true,
      opacity: 0.9, // Higher max opacity for better visibility when faded in
      blending: element === 'fire' || element === 'lightning' ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false,
      sizeAttenuation: true,
      alphaTest: 0.01, // Remove very transparent particles
      map: this.createParticleTexture(element)
    });
  }

  /**
   * Create particle texture
   */
  private createParticleTexture(element: SpellElement): THREE.Texture {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    
    switch (element) {
      case 'fire':
        gradient.addColorStop(0, '#ffffff');
        gradient.addColorStop(0.3, '#ff6b35');
        gradient.addColorStop(0.7, '#ff4400');
        gradient.addColorStop(1, 'rgba(0,0,0,0)');
        break;
      case 'ice':
        gradient.addColorStop(0, '#ffffff');
        gradient.addColorStop(0.3, '#3b82f6');
        gradient.addColorStop(1, 'rgba(0,0,0,0)');
        break;
      case 'lightning':
        // Create electric blue-white gradient with sharp core
        gradient.addColorStop(0, '#ffffff'); // Bright white core
        gradient.addColorStop(0.2, '#00bfff'); // Electric blue
        gradient.addColorStop(0.5, '#1e90ff'); // Deeper blue
        gradient.addColorStop(0.8, '#4169e1'); // Royal blue edge
        gradient.addColorStop(1, 'rgba(0,0,0,0)'); // Transparent edge
        break;
      default:
        gradient.addColorStop(0, '#ffffff');
        gradient.addColorStop(0.5, '#8b5cf6');
        gradient.addColorStop(1, 'rgba(0,0,0,0)');
    }
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
    
    const texture = new THREE.Texture(canvas);
    texture.needsUpdate = true;
    return texture;
  }

  /**
   * Get colors for element
   */
  private getElementColors(element: SpellElement): string[] {
    const colors = (() => {
      switch (element) {
        case 'fire': return ['#ff6b35', '#ff4500', '#ffa500'];
        case 'ice': return ['#3b82f6', '#87ceeb', '#b0e0e6'];
        case 'lightning': return ['#00bfff', '#87ceeb', '#ffffff']; // Electric blue-white lightning
        case 'acid': return ['#10b981', '#32cd32', '#7cfc00'];
        default: return ['#8b5cf6', '#a78bfa', '#c4b5fd'];
      }
    })();
    
    console.log(`🎨 Element colors for ${element}:`, colors);
    return colors;
  }

  /**
   * Remove effect
   */
  public removeEffect(effectId: string): void {
    const effect = this.activeEffects.get(effectId);
    if (effect) {
      this.scene.remove(effect.mesh);
      effect.mesh.geometry?.dispose();
      
      // Handle material disposal properly
      if (effect.mesh.material) {
        if (Array.isArray(effect.mesh.material)) {
          effect.mesh.material.forEach(mat => mat.dispose());
        } else {
          effect.mesh.material.dispose();
        }
      }
      
      this.activeEffects.delete(effectId);
    }
  }

  /**
   * Dispose all effects
   */
  public dispose(): void {
    for (const [id] of this.activeEffects) {
      this.removeEffect(id);
    }
  }
}
