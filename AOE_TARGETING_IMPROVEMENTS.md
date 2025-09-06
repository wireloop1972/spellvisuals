# AoE Targeting System Improvements

## 🎯 Issues Fixed

Based on your feedback, I've implemented a proper AoE targeting system that shows yellow circles for all entities affected by area-of-effect spells.

### ✅ **Key Improvements:**

1. **🎯 Proper AoE Targeting Logic**
   - **Mouse hover detection**: When you hover over an enemy, the system calculates which entities are affected by the AoE
   - **Cone AoE calculation**: Uses precise geometry to determine if entities are within the 60-degree, 15-foot cone
   - **Multi-target support**: Shows yellow rings for ALL entities that would be hit by the spell

2. **👥 Second Goblin Added**
   - **New entity**: `mob_goblin_2` positioned at `(1.5, 0.5, -2)` for AoE testing
   - **Different color**: Slightly different green shade (`#8fbc8f`) to distinguish from first goblin
   - **Strategic positioning**: Placed to be within Burning Hands cone range when targeting the first goblin

3. **💛 Yellow AoE Indicators**
   - **AoE rings**: Yellow pulsing rings (`#eab308`) appear around ALL entities affected by AoE spells
   - **Visual hierarchy**: AoE rings are larger and outside other rings for clear visibility
   - **Smooth animation**: Pulsing effect at 3Hz for clear indication

4. **🎮 Enhanced User Experience**
   - **Hover-to-preview**: Hover over any enemy to see the full AoE effect
   - **Multi-target damage**: Damage numbers appear for ALL affected entities when spell is cast
   - **Staggered effects**: Damage displays are staggered by 200ms per target for clarity

## 🔧 Technical Implementation

### AoE Detection Algorithm
```typescript
const getEntitiesInCone = useCallback((targetEntityId: string): string[] => {
  const caster = entities.find(e => e.id === 'pc_mage');
  const primaryTarget = entities.find(e => e.id === targetEntityId);
  
  const casterPos = new THREE.Vector3().copy(caster.components.transform.position);
  const targetPos = new THREE.Vector3().copy(primaryTarget.components.transform.position);
  const direction = new THREE.Vector3().subVectors(targetPos, casterPos).normalize();
  
  const affectedEntities: string[] = [];
  const coneRange = 3.0; // 15 feet / 5
  const coneAngle = Math.PI / 3; // 60 degrees
  
  entities.forEach(entity => {
    if (entity.id === 'pc_mage' || !entity.components.transform) return;
    
    const entityPos = new THREE.Vector3().copy(entity.components.transform.position);
    const toEntity = new THREE.Vector3().subVectors(entityPos, casterPos);
    const distance = toEntity.length();
    
    // Check if entity is within cone range and angle
    if (distance <= coneRange) {
      const angle = toEntity.normalize().angleTo(direction);
      if (angle <= coneAngle / 2) {
        affectedEntities.push(entity.id);
      }
    }
  });
  
  return affectedEntities;
}, []);
```

### Visual Ring System
```typescript
// AoE Ring (Yellow for affected entities)
const aoeRing = useMemo(() => {
  if (isAffectedByAoE) {
    return createSelectionRing(
      (entity.components.selection?.ringRadius || 0.5) + 0.2, // Larger radius
      0.05, // Thicker ring
      '#eab308' // Yellow color
    );
  }
  return null;
}, [isAffectedByAoE, entity.components.selection?.ringRadius]);
```

### Multi-Target Damage System
```typescript
// Show damage for each affected entity
affected.forEach((affectedId, index) => {
  const affectedEntity = entities.find(e => e.id === affectedId);
  if (affectedEntity?.components.transform) {
    const affectedPos = new THREE.Vector3().copy(affectedEntity.components.transform.position);
    
    // Stagger damage display slightly for multiple targets
    setTimeout(() => {
      effectManagerRef.current?.showDamage(baseDamage, affectedPos, 'damage');
      
      // Show saving throws for AoE spells
      if (selectedSpell === 'Burning Hands') {
        setTimeout(() => {
          const saveSuccess = Math.random() > 0.5;
          effectManagerRef.current?.showSavingThrow(saveSuccess, affectedPos);
        }, 500);
      }
    }, index * 200); // Stagger by 200ms per target
  }
});
```

## 🎮 User Experience Flow

### For Single Target Spells (Fire Bolt):
1. **Hover enemy** → Green/Red ring (range indication)
2. **Click enemy** → Single target effect and damage

### For AoE Spells (Burning Hands):
1. **Hover enemy** → **Yellow rings appear on ALL affected entities**
2. **Cone visualization** → Shows the area of effect
3. **Click enemy** → **All affected entities take damage with staggered timing**

## 🎯 Visual Indicators

### Ring Color System:
- **🔵 Blue**: Selected entity (caster)
- **🟢 Green**: Hovered entity (in range)
- **🔴 Red**: Hovered entity (out of range)
- **🟡 Yellow**: Entity affected by AoE spell
- **🟠 Orange**: Targeted entity (single target spells)

### Ring Hierarchy (from inner to outer):
1. **Selection ring** (entity's base ring)
2. **Target ring** (orange, for targeted entity)
3. **Hover ring** (green/red, for range indication)
4. **AoE ring** (yellow, for AoE affected entities)

## 🚀 Result

The AoE targeting system now provides:

✅ **Accurate AoE detection** - Proper cone geometry calculations
✅ **Clear visual feedback** - Yellow rings for all affected entities
✅ **Multi-target support** - Both goblins can be affected simultaneously
✅ **Intuitive interaction** - Hover to preview, click to cast
✅ **Professional presentation** - Staggered damage and smooth animations

### Demo Scenario:
1. **Select "Burning Hands"**
2. **Hover over the first goblin**
3. **See yellow rings appear on BOTH goblins** (if positioned correctly)
4. **Click to cast**
5. **Watch damage numbers appear on all affected targets**

The system is now ready for complex AoE spells and provides clear visual feedback for tactical decision-making! 🔥⚡
