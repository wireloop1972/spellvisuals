import * as THREE from 'three';
import { Text } from 'troika-three-text';

export type SpellElement = 'fire' | 'ice' | 'lightning' | 'acid' | 'force' | 'necrotic' | 'radiant' | 'psychic' | 'thunder' | 'poison';
export type EffectQuality = 'low' | 'medium' | 'high' | 'ultra';

export interface AnimatedSpellConfig {
  type: 'projectile' | 'cone_aoe' | 'sphere_aoe' | 'line_aoe' | 'caster_aura';
  element: SpellElement;
  particleCount: number;
  lifetime: number;
  colors: string[];
  startPosition: THREE.Vector3;
  endPosition?: THREE.Vector3;
  direction?: THREE.Vector3;
  size: number;
  speed: number;
  spread: number;
}

export interface AnimatedEffect {
  id: string;
  mesh: THREE.Points | THREE.Group;
  shader?: THREE.ShaderMaterial;
  startTime: number;
  lifetime: number;
  config: AnimatedSpellConfig;
  uniforms?: { [key: string]: THREE.IUniform };
}

/**
 * PROFESSIONAL ANIMATED SPELL SYSTEM
 * 
 * Modern Three.js animation system with GPU acceleration
 * Features:
 * - Custom vertex/fragment shaders for particle animation
 * - Smooth interpolation and easing functions
 * - GPU-accelerated particle movement
 * - Professional visual effects with proper physics
 * - Optimized for 60fps performance
 */
export class AnimatedSpellSystem {
  private scene: THREE.Scene;
  private clock: THREE.Clock;
  private activeEffects: Map<string, AnimatedEffect> = new Map();
  private effectQuality: EffectQuality = 'medium';
  
  // Professional shader templates
  private vertexShader = `
    uniform float time;
    uniform float lifetime;
    uniform vec3 velocity;
    uniform float spread;
    uniform float gravity;
    uniform float turbulence;
    
    attribute float startTime;
    attribute vec3 initialVelocity;
    attribute float particleLifetime;
    attribute float size;
    
    varying float vAlpha;
    varying vec3 vColor;
    
    void main() {
      float age = time - startTime;
      float normalizedAge = age / particleLifetime;
      
      // Calculate animated position
      vec3 pos = position;
      
      if (age > 0.0 && normalizedAge < 1.0) {
        // Apply initial velocity and physics
        vec3 vel = initialVelocity;
        pos += vel * age;
        
        // Apply gravity
        pos.y += gravity * age * age * 0.5;
        
        // Add turbulence for realistic movement
        pos.x += sin(time * 8.0 + position.x * 10.0) * turbulence * age;
        pos.z += cos(time * 6.0 + position.z * 10.0) * turbulence * age;
        
        // Smooth fade in/out
        if (normalizedAge < 0.1) {
          vAlpha = normalizedAge * 10.0; // Fade in
        } else if (normalizedAge > 0.8) {
          vAlpha = (1.0 - normalizedAge) * 5.0; // Fade out
        } else {
          vAlpha = 1.0;
        }
      } else {
        vAlpha = 0.0;
      }
      
      // Calculate model view position
      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      
      // Set particle size with distance attenuation
      float distance = length(mvPosition.xyz);
      gl_PointSize = size * vAlpha * (300.0 / max(distance, 1.0));
      
      gl_Position = projectionMatrix * mvPosition;
    }
  `;
  
  private fragmentShader = `
    uniform vec3 color1;
    uniform vec3 color2;
    uniform vec3 color3;
    uniform float time;
    uniform sampler2D particleTexture;
    
    varying float vAlpha;
    
    void main() {
      // Create professional particle texture
      vec2 uv = gl_PointCoord;
      float dist = distance(uv, vec2(0.5));
      
      if (dist > 0.5) discard;
      
      // Smooth circular particle
      float alpha = 1.0 - smoothstep(0.3, 0.5, dist);
      
      // Dynamic color mixing
      vec3 color = mix(color1, color2, sin(time * 4.0) * 0.5 + 0.5);
      color = mix(color, color3, cos(time * 3.0) * 0.3 + 0.7);
      
      // Professional glow effect
      float glow = exp(-dist * 8.0);
      color += vec3(glow * 0.3);
      
      gl_FragColor = vec4(color, alpha * vAlpha);
    }
  `;

  constructor(scene: THREE.Scene, quality: EffectQuality = 'medium') {
    this.scene = scene;
    this.clock = new THREE.Clock();
    this.effectQuality = quality;
  }

  /**
   * Create animated spell effect with GPU acceleration
   */
  public createAnimatedSpell(config: AnimatedSpellConfig): string {
    const effectId = `animated_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    let effect: AnimatedEffect;
    
    switch (config.type) {
      case 'projectile':
        effect = this.createAnimatedProjectile(effectId, config);
        break;
      case 'cone_aoe':
        effect = this.createAnimatedCone(effectId, config);
        break;
      case 'sphere_aoe':
        effect = this.createAnimatedSphere(effectId, config);
        break;
      case 'caster_aura':
        effect = this.createAnimatedAura(effectId, config);
        break;
      default:
        effect = this.createAnimatedProjectile(effectId, config);
    }
    
    this.scene.add(effect.mesh);
    this.activeEffects.set(effectId, effect);
    
    return effectId;
  }

  /**
   * Create animated projectile with particle trail
   */
  private createAnimatedProjectile(id: string, config: AnimatedSpellConfig): AnimatedEffect {
    const geometry = new THREE.BufferGeometry();
    const particleCount = this.getParticleCount();
    
    // Create buffer attributes
    const positions = new Float32Array(particleCount * 3);
    const initialVelocities = new Float32Array(particleCount * 3);
    const startTimes = new Float32Array(particleCount);
    const particleLifetimes = new Float32Array(particleCount);
    const sizes = new Float32Array(particleCount);
    
    // Calculate projectile direction
    const direction = config.endPosition 
      ? new THREE.Vector3().subVectors(config.endPosition, config.startPosition).normalize()
      : new THREE.Vector3(1, 0, 0);
    
    const currentTime = this.clock.getElapsedTime();
    
    // Initialize particles along projectile path
    for (let i = 0; i < particleCount; i++) {
      const t = i / particleCount;
      const trailOffset = t * 2.0; // 2-unit trail length
      
      // Position particles along the trail
      positions[i * 3] = config.startPosition.x - direction.x * trailOffset;
      positions[i * 3 + 1] = config.startPosition.y - direction.y * trailOffset;
      positions[i * 3 + 2] = config.startPosition.z - direction.z * trailOffset;
      
      // Initial velocity with spread
      const spreadX = (Math.random() - 0.5) * config.spread;
      const spreadY = (Math.random() - 0.5) * config.spread;
      const spreadZ = (Math.random() - 0.5) * config.spread;
      
      initialVelocities[i * 3] = direction.x * config.speed + spreadX;
      initialVelocities[i * 3 + 1] = direction.y * config.speed + spreadY;
      initialVelocities[i * 3 + 2] = direction.z * config.speed + spreadZ;
      
      // Stagger particle start times for trail effect
      startTimes[i] = currentTime + t * 0.1;
      particleLifetimes[i] = config.lifetime * (0.8 + Math.random() * 0.4);
      sizes[i] = config.size * (0.5 + Math.random() * 0.5);
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('initialVelocity', new THREE.BufferAttribute(initialVelocities, 3));
    geometry.setAttribute('startTime', new THREE.BufferAttribute(startTimes, 1));
    geometry.setAttribute('particleLifetime', new THREE.BufferAttribute(particleLifetimes, 1));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    
    // Create shader material with uniforms
    const uniforms = {
      time: { value: currentTime },
      lifetime: { value: config.lifetime },
      velocity: { value: direction.clone().multiplyScalar(config.speed) },
      spread: { value: config.spread },
      gravity: { value: -2.0 },
      turbulence: { value: 0.1 },
      color1: { value: new THREE.Color(config.colors[0]) },
      color2: { value: new THREE.Color(config.colors[1] || config.colors[0]) },
      color3: { value: new THREE.Color(config.colors[2] || config.colors[0]) },
      particleTexture: { value: this.createParticleTexture(config.element) }
    };
    
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: this.vertexShader,
      fragmentShader: this.fragmentShader,
      transparent: true,
      blending: config.element === 'fire' ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false,
      vertexColors: false
    });
    
    const mesh = new THREE.Points(geometry, material);
    
    return {
      id,
      mesh,
      shader: material,
      startTime: currentTime,
      lifetime: config.lifetime,
      config,
      uniforms
    };
  }

  /**
   * Create animated cone effect
   */
  private createAnimatedCone(id: string, config: AnimatedSpellConfig): AnimatedEffect {
    const geometry = new THREE.BufferGeometry();
    const particleCount = this.getParticleCount();
    
    const positions = new Float32Array(particleCount * 3);
    const initialVelocities = new Float32Array(particleCount * 3);
    const startTimes = new Float32Array(particleCount);
    const particleLifetimes = new Float32Array(particleCount);
    const sizes = new Float32Array(particleCount);
    
    const direction = config.direction || new THREE.Vector3(0, 0, 1);
    const coneAngle = Math.PI / 6; // 30 degrees
    const currentTime = this.clock.getElapsedTime();
    
    // Generate cone particles
    for (let i = 0; i < particleCount; i++) {
      // Random position within cone
      const distance = Math.random() * 3.0; // 3 unit cone range
      const angle = (Math.random() - 0.5) * coneAngle * 2;
      const rotAngle = Math.random() * Math.PI * 2;
      
      // Position in cone space
      const x = distance * Math.sin(angle) * Math.cos(rotAngle);
      const y = Math.random() * 0.5;
      const z = distance * Math.cos(angle);
      
      positions[i * 3] = config.startPosition.x + x;
      positions[i * 3 + 1] = config.startPosition.y + y;
      positions[i * 3 + 2] = config.startPosition.z + z;
      
      // Velocity outward from cone origin
      const velocityMagnitude = config.speed * (0.5 + Math.random() * 0.5);
      initialVelocities[i * 3] = x * velocityMagnitude * 0.3;
      initialVelocities[i * 3 + 1] = y * velocityMagnitude + 1.0;
      initialVelocities[i * 3 + 2] = z * velocityMagnitude * 0.3;
      
      startTimes[i] = currentTime + Math.random() * 0.2;
      particleLifetimes[i] = config.lifetime * (0.7 + Math.random() * 0.6);
      sizes[i] = config.size * (0.3 + Math.random() * 0.7);
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('initialVelocity', new THREE.BufferAttribute(initialVelocities, 3));
    geometry.setAttribute('startTime', new THREE.BufferAttribute(startTimes, 1));
    geometry.setAttribute('particleLifetime', new THREE.BufferAttribute(particleLifetimes, 1));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    
    const uniforms = {
      time: { value: currentTime },
      lifetime: { value: config.lifetime },
      velocity: { value: new THREE.Vector3(0, 2, 0) },
      spread: { value: config.spread },
      gravity: { value: -1.0 },
      turbulence: { value: 0.2 },
      color1: { value: new THREE.Color(config.colors[0]) },
      color2: { value: new THREE.Color(config.colors[1] || config.colors[0]) },
      color3: { value: new THREE.Color(config.colors[2] || config.colors[0]) },
      particleTexture: { value: this.createParticleTexture(config.element) }
    };
    
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: this.vertexShader,
      fragmentShader: this.fragmentShader,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    
    const mesh = new THREE.Points(geometry, material);
    
    return {
      id,
      mesh,
      shader: material,
      startTime: currentTime,
      lifetime: config.lifetime,
      config,
      uniforms
    };
  }

  /**
   * Create animated sphere explosion
   */
  private createAnimatedSphere(id: string, config: AnimatedSpellConfig): AnimatedEffect {
    const geometry = new THREE.BufferGeometry();
    const particleCount = this.getParticleCount();
    
    const positions = new Float32Array(particleCount * 3);
    const initialVelocities = new Float32Array(particleCount * 3);
    const startTimes = new Float32Array(particleCount);
    const particleLifetimes = new Float32Array(particleCount);
    const sizes = new Float32Array(particleCount);
    
    const currentTime = this.clock.getElapsedTime();
    
    // Generate sphere explosion particles
    for (let i = 0; i < particleCount; i++) {
      // Random direction for explosion
      const phi = Math.random() * Math.PI * 2;
      const theta = Math.random() * Math.PI;
      
      // Start particles at center
      positions[i * 3] = config.startPosition.x;
      positions[i * 3 + 1] = config.startPosition.y;
      positions[i * 3 + 2] = config.startPosition.z;
      
      // Velocity outward in all directions
      const velocityMagnitude = config.speed * (0.5 + Math.random() * 0.5);
      initialVelocities[i * 3] = Math.sin(theta) * Math.cos(phi) * velocityMagnitude;
      initialVelocities[i * 3 + 1] = Math.cos(theta) * velocityMagnitude;
      initialVelocities[i * 3 + 2] = Math.sin(theta) * Math.sin(phi) * velocityMagnitude;
      
      startTimes[i] = currentTime + Math.random() * 0.1;
      particleLifetimes[i] = config.lifetime * (0.8 + Math.random() * 0.4);
      sizes[i] = config.size * (0.4 + Math.random() * 0.6);
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('initialVelocity', new THREE.BufferAttribute(initialVelocities, 3));
    geometry.setAttribute('startTime', new THREE.BufferAttribute(startTimes, 1));
    geometry.setAttribute('particleLifetime', new THREE.BufferAttribute(particleLifetimes, 1));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    
    const uniforms = {
      time: { value: currentTime },
      lifetime: { value: config.lifetime },
      velocity: { value: new THREE.Vector3(0, 0, 0) },
      spread: { value: config.spread },
      gravity: { value: -3.0 },
      turbulence: { value: 0.15 },
      color1: { value: new THREE.Color(config.colors[0]) },
      color2: { value: new THREE.Color(config.colors[1] || config.colors[0]) },
      color3: { value: new THREE.Color(config.colors[2] || config.colors[0]) },
      particleTexture: { value: this.createParticleTexture(config.element) }
    };
    
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: this.vertexShader,
      fragmentShader: this.fragmentShader,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    
    const mesh = new THREE.Points(geometry, material);
    
    return {
      id,
      mesh,
      shader: material,
      startTime: currentTime,
      lifetime: config.lifetime,
      config,
      uniforms
    };
  }

  /**
   * Create animated caster aura
   */
  private createAnimatedAura(id: string, config: AnimatedSpellConfig): AnimatedEffect {
    const geometry = new THREE.BufferGeometry();
    const particleCount = Math.floor(this.getParticleCount() * 0.5);
    
    const positions = new Float32Array(particleCount * 3);
    const initialVelocities = new Float32Array(particleCount * 3);
    const startTimes = new Float32Array(particleCount);
    const particleLifetimes = new Float32Array(particleCount);
    const sizes = new Float32Array(particleCount);
    
    const currentTime = this.clock.getElapsedTime();
    
    // Generate spiral aura particles
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 4;
      const radius = 0.5 + Math.random() * 0.3;
      const height = Math.random() * 2.0;
      
      positions[i * 3] = config.startPosition.x + radius * Math.cos(angle);
      positions[i * 3 + 1] = config.startPosition.y + height;
      positions[i * 3 + 2] = config.startPosition.z + radius * Math.sin(angle);
      
      // Spiral upward velocity
      initialVelocities[i * 3] = -Math.sin(angle) * 0.5;
      initialVelocities[i * 3 + 1] = 0.8 + Math.random() * 0.4;
      initialVelocities[i * 3 + 2] = Math.cos(angle) * 0.5;
      
      startTimes[i] = currentTime + Math.random() * 0.5;
      particleLifetimes[i] = config.lifetime * (0.9 + Math.random() * 0.2);
      sizes[i] = config.size * 0.3 * (0.5 + Math.random() * 0.5);
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('initialVelocity', new THREE.BufferAttribute(initialVelocities, 3));
    geometry.setAttribute('startTime', new THREE.BufferAttribute(startTimes, 1));
    geometry.setAttribute('particleLifetime', new THREE.BufferAttribute(particleLifetimes, 1));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    
    const uniforms = {
      time: { value: currentTime },
      lifetime: { value: config.lifetime },
      velocity: { value: new THREE.Vector3(0, 1, 0) },
      spread: { value: 0.2 },
      gravity: { value: 0.0 },
      turbulence: { value: 0.05 },
      color1: { value: new THREE.Color('#00ffcc') },
      color2: { value: new THREE.Color('#00ccaa') },
      color3: { value: new THREE.Color('#33ff99') },
      particleTexture: { value: this.createParticleTexture('force') }
    };
    
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: this.vertexShader,
      fragmentShader: this.fragmentShader,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    
    const mesh = new THREE.Points(geometry, material);
    
    return {
      id,
      mesh,
      shader: material,
      startTime: currentTime,
      lifetime: config.lifetime,
      config,
      uniforms
    };
  }

  /**
   * Update all animations - called every frame
   */
  public updateAnimations(): void {
    const currentTime = this.clock.getElapsedTime();
    
    for (const [effectId, effect] of this.activeEffects.entries()) {
      const elapsed = currentTime - effect.startTime;
      
      // Remove expired effects
      if (elapsed > effect.lifetime) {
        this.removeEffect(effectId);
        continue;
      }
      
      // Update shader uniforms for animation
      if (effect.uniforms) {
        effect.uniforms.time.value = currentTime;
      }
    }
  }

  /**
   * Create professional particle texture
   */
  private createParticleTexture(element: SpellElement): THREE.Texture {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    
    // Create smooth radial gradient
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    
    switch (element) {
      case 'fire':
        gradient.addColorStop(0, '#ffffff');
        gradient.addColorStop(0.2, '#ffff88');
        gradient.addColorStop(0.4, '#ff6b35');
        gradient.addColorStop(0.7, '#ff4400');
        gradient.addColorStop(1, 'rgba(0,0,0,0)');
        break;
      case 'ice':
        gradient.addColorStop(0, '#ffffff');
        gradient.addColorStop(0.3, '#3b82f6');
        gradient.addColorStop(0.6, '#87ceeb');
        gradient.addColorStop(1, 'rgba(0,0,0,0)');
        break;
      case 'lightning':
        gradient.addColorStop(0, '#ffffff'); // Bright white core
        gradient.addColorStop(0.1, '#00bfff'); // Electric blue
        gradient.addColorStop(0.4, '#87ceeb'); // Sky blue
        gradient.addColorStop(0.8, '#1e90ff'); // Deeper blue
        gradient.addColorStop(1, 'rgba(0,0,0,0)'); // Transparent edge
        break;
      default:
        gradient.addColorStop(0, '#ffffff');
        gradient.addColorStop(0.3, '#8b5cf6');
        gradient.addColorStop(0.7, '#6366f1');
        gradient.addColorStop(1, 'rgba(0,0,0,0)');
    }
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
    
    const texture = new THREE.Texture(canvas);
    texture.needsUpdate = true;
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    
    return texture;
  }

  /**
   * Get particle count based on quality
   */
  private getParticleCount(): number {
    const budgets = {
      low: 200,
      medium: 500,
      high: 1000,
      ultra: 2000
    };
    return budgets[this.effectQuality];
  }

  /**
   * Remove effect from scene
   */
  public removeEffect(effectId: string): void {
    const effect = this.activeEffects.get(effectId);
    if (effect) {
      this.scene.remove(effect.mesh);
      
      // Dispose of geometry and materials
      if (effect.mesh instanceof THREE.Points) {
        effect.mesh.geometry?.dispose();
        effect.mesh.material?.dispose?.();
      } else if (effect.mesh instanceof THREE.Group) {
        effect.mesh.traverse((child) => {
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
      
      this.activeEffects.delete(effectId);
    }
  }

  /**
   * Set animation quality
   */
  public setQuality(quality: EffectQuality): void {
    this.effectQuality = quality;
  }

  /**
   * Dispose of all effects
   */
  public dispose(): void {
    for (const [id] of this.activeEffects) {
      this.removeEffect(id);
    }
    this.activeEffects.clear();
  }
}
