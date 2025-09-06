import * as THREE from 'three';
import { SpellMeta, SpellVisualPlan, TargetingMode } from '@/types/ecs';

// Constants from the guide
export const GRID_FEET_PER_UNIT = 5;
export const GROUND_Y = 0.02;

// Example spell metadata from the guide
export const spellMeta: Record<string, SpellMeta> = {
  'Fire Bolt': {
    active: true,
    combatUse: true,
    targetingType: 'single',
    rangeFeet: 120,
    attackKind: 'attackRoll',
    damageDice: '1d10',
    damageType: 'fire',
    scaling: 'cantrip',
    tags: ['projectile', 'ranged', 'evocation'],
  },
  'Burning Hands': {
    active: true,
    combatUse: true,
    targetingType: 'cone',
    rangeFeet: 0,
    aoeSizeFeet: 15,
    attackKind: 'save',
    saveType: 'dex',
    halfOnSave: true,
    damageDice: '3d6',
    damageType: 'fire',
    concentration: false,
    durationSeconds: 0,
    tags: ['aoe', 'close', 'evocation'],
  },
  'Cone of Cold': {
    active: true,
    combatUse: true,
    targetingType: 'cone',
    rangeFeet: 0, // Self-cast
    aoeSizeFeet: 60, // 60-foot cone
    attackKind: 'save',
    saveType: 'con',
    halfOnSave: true,
    damageDice: '8d8',
    damageType: 'cold',
    concentration: false,
    durationSeconds: 0,
    tags: ['aoe', 'evocation', 'cold'],
  },
  'Acid Splash': {
    active: true,
    combatUse: true,
    targetingType: 'sphere', // Small AoE splash
    rangeFeet: 60,
    aoeSizeFeet: 5, // 5-foot radius
    attackKind: 'save',
    saveType: 'dex',
    halfOnSave: false, // No damage on successful save
    damageDice: '1d6',
    damageType: 'acid',
    scaling: 'cantrip',
    concentration: false,
    durationSeconds: 0,
    tags: ['projectile', 'aoe', 'conjuration'],
  },
};

// Damage color palette from the guide
export function colorForDamageType(damageType?: string): string {
  switch (damageType) {
    case 'fire': return '#ff6b35';
    case 'cold': return '#3b82f6';
    case 'lightning': return '#eab308';
    case 'acid': return '#10b981';
    case 'poison': return '#8b5cf6';
    case 'necrotic': return '#6b7280';
    case 'radiant': return '#fbbf24';
    case 'psychic': return '#ec4899';
    case 'thunder': return '#0ea5e9';
    case 'force': return '#8b5cf6';
    default: return '#6366f1';
  }
}

// Convert spell metadata to visual plan
export function planFromMeta(meta: SpellMeta, spellName: string = ''): SpellVisualPlan {
  const targeting = (meta.targetingType ?? 'single') as TargetingMode;
  const rangeUnits = (meta.rangeFeet ?? 30) / 5;
  const aoeUnits = meta.aoeSizeFeet ? meta.aoeSizeFeet / 5 : undefined;
  
  return {
    spellName,
    targeting,
    rangeUnits,
    aoeUnits,
    lineLengthUnits: targeting === 'line' ? rangeUnits : undefined,
    coneAngleDeg: targeting === 'cone' ? 60 : undefined,
    damageColor: colorForDamageType(meta.damageType),
    showRangeBubble: targeting !== 'self',
    selectionStyle: 'ring',
  };
}

// Professional spell visual effects with calculated geometry
export function buildVisualMeshes(
  plan: SpellVisualPlan,
  casterPos: THREE.Vector3,
  aimPos: THREE.Vector3,
  damageColor: string,
): THREE.Object3D[] {
  const meshes: THREE.Object3D[] = [];

  // Range indicator - thin outline only
  if (plan.showRangeBubble) {
    const rangeOutline = createRangeOutline(plan.rangeUnits, damageColor);
    rangeOutline.position.copy(casterPos).setY(0.01);
    meshes.push(rangeOutline);
  }

  switch (plan.targeting) {
    case 'single': {
      const projectile = createProjectileLine(casterPos, aimPos, plan.rangeUnits, damageColor);
      meshes.push(projectile);
      break;
    }
    case 'cone': {
      const coneRange = (plan.aoeUnits || 3); // Use aoeUnits for cone range
      const cone = createProfessionalCone(casterPos, aimPos, damageColor, coneRange);
      meshes.push(cone);
      break;
    }
    case 'sphere': {
      const sphere = createSphereAoE(aimPos, plan.aoeUnits ?? 1, damageColor);
      meshes.push(sphere);
      break;
    }
    case 'cylinder': {
      const cylinder = createCylinderAoE(aimPos, plan.aoeUnits ?? 3, damageColor);
      meshes.push(cylinder);
      break;
    }
    case 'line': {
      const line = createLineAoE(casterPos, aimPos, plan.lineLengthUnits ?? plan.rangeUnits, damageColor);
      meshes.push(line);
      break;
    }
  }

  return meshes;
}

// Create professional range outline (thin line only)
function createRangeOutline(rangeUnits: number, color: string): THREE.Line {
  const segments = 64;
  const points: THREE.Vector3[] = [];
  
  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments) * Math.PI * 2;
    const x = Math.cos(angle) * rangeUnits;
    const z = Math.sin(angle) * rangeUnits;
    points.push(new THREE.Vector3(x, 0, z));
  }
  
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0.8,
    linewidth: 2,
  });
  
  return new THREE.Line(geometry, material);
}

// Create professional cone using calculated vertices
function createProfessionalCone(casterPos: THREE.Vector3, aimPos: THREE.Vector3, color: string, coneRange: number = 3.0): THREE.Mesh {
  // Calculate cone dimensions based on range (60 degree cone)
  const halfAngleRadians = Math.PI / 6; // 30 degrees (half of 60)
  const endWidthHalf = coneRange * Math.tan(halfAngleRadians);
  
  // Use calculated vertices for the cone
  const positions = new Float32Array([
    0, 0, 0,                           // Origin (caster)
    -endWidthHalf, 0, coneRange,      // Left end
    endWidthHalf, 0, coneRange        // Right end
  ]);
  
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setIndex([0, 1, 2]);
  
  // Calculate direction from caster to aim
  const direction = new THREE.Vector3().subVectors(aimPos, casterPos).normalize();
  const angle = Math.atan2(direction.x, direction.z);
  
  // Professional material with gradient effect
  const material = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.4,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  
  const cone = new THREE.Mesh(geometry, material);
  cone.position.copy(casterPos).setY(0.02);
  cone.rotation.y = angle;
  
  // Add outline for better visibility
  const outlineGeometry = new THREE.BufferGeometry();
  const outlinePositions = new Float32Array([
    0, 0, 0,                           // Origin
    -endWidthHalf, 0, coneRange,      // Left end
    endWidthHalf, 0, coneRange,       // Right end
    0, 0, 0                           // Back to origin
  ]);
  outlineGeometry.setAttribute('position', new THREE.BufferAttribute(outlinePositions, 3));
  
  const outlineMaterial = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0.9,
    linewidth: 3,
  });
  
  const outline = new THREE.Line(outlineGeometry, outlineMaterial);
  outline.position.copy(casterPos).setY(0.03);
  outline.rotation.y = angle;
  
  const group = new THREE.Group();
  group.add(cone);
  group.add(outline);
  
  return group as THREE.Mesh;
}

// Create professional projectile line
function createProjectileLine(casterPos: THREE.Vector3, aimPos: THREE.Vector3, maxRange: number, color: string): THREE.Line {
  const direction = new THREE.Vector3().subVectors(aimPos, casterPos);
  const distance = Math.min(direction.length(), maxRange);
  direction.normalize().multiplyScalar(distance);
  
  const endPos = new THREE.Vector3().addVectors(casterPos, direction);
  endPos.y = 0.1; // Slightly above ground
  
  const points = [
    new THREE.Vector3(casterPos.x, 0.1, casterPos.z),
    endPos
  ];
  
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0.9,
    linewidth: 4,
  });
  
  return new THREE.Line(geometry, material);
}

// Create sphere AoE with filled hue appearance
function createSphereAoE(center: THREE.Vector3, radius: number, color: string): THREE.Group {
  const group = new THREE.Group();
  
  // Create filled translucent sphere
  const sphereGeometry = new THREE.SphereGeometry(radius, 32, 16);
  const sphereMaterial = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.3,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  
  const sphere = new THREE.Mesh(sphereGeometry, sphereMaterial);
  sphere.position.copy(center).setY(0.1); // Position on ground level
  
  // Add subtle outline for better definition
  const outlineGeometry = new THREE.SphereGeometry(radius * 1.02, 16, 8);
  const edges = new THREE.EdgesGeometry(outlineGeometry);
  const outlineMaterial = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0.6,
    linewidth: 1,
  });
  
  const outline = new THREE.LineSegments(edges, outlineMaterial);
  outline.position.copy(center).setY(0.1);
  
  group.add(sphere);
  group.add(outline);
  group.position.setY(0.02); // Slightly above ground
  
  return group;
}

// Create cylinder AoE outline
function createCylinderAoE(center: THREE.Vector3, radius: number, color: string): THREE.LineSegments {
  const geometry = new THREE.CylinderGeometry(radius, radius, 0.2, 32);
  const edges = new THREE.EdgesGeometry(geometry);
  const material = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0.8,
    linewidth: 2,
  });
  
  const cylinder = new THREE.LineSegments(edges, material);
  cylinder.position.copy(center).setY(0.1);
  
  return cylinder;
}

// Create line AoE
function createLineAoE(casterPos: THREE.Vector3, aimPos: THREE.Vector3, length: number, color: string): THREE.Mesh {
  const direction = new THREE.Vector3().subVectors(aimPos, casterPos).setY(0).normalize();
  const actualLength = Math.min(direction.length() * length, length);
  
  const geometry = new THREE.PlaneGeometry(0.4, actualLength);
  const material = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.4,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  
  const line = new THREE.Mesh(geometry, material);
  line.position.copy(casterPos).addScaledVector(direction, actualLength / 2).setY(0.05);
  line.rotation.x = -Math.PI / 2;
  line.lookAt(casterPos.x + direction.x, casterPos.y, casterPos.z + direction.z);
  
  return line;
}

// Helper to create selection ring geometry
export function createSelectionRing(
  radius: number,
  thickness: number = 0.02,
  color: string = '#4ade80'
): THREE.Mesh {
  const geometry = new THREE.RingGeometry(radius - thickness, radius, 64);
  const material = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.8,
    side: THREE.DoubleSide,
  });
  
  const ring = new THREE.Mesh(geometry, material);
  ring.rotation.x = -Math.PI / 2; // Lay flat on ground
  ring.position.y = GROUND_Y + 0.01; // Slightly above ground
  
  return ring;
}
