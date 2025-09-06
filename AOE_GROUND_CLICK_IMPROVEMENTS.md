# AoE Ground-Click Casting System

## 🎯 Problem Solved

**Issue**: For AoE spells, users had to click on a specific target entity to cast, but logically they should be able to click anywhere on the ground when yellow targets are visible.

**Solution**: Implemented separate casting logic for single-target vs AoE spells with ground-click support.

## ✅ **Key Improvements:**

### 🎮 **Intuitive Spell Casting Logic**

#### **Single Target Spells (Fire Bolt):**
- **Entity Click Required**: Must click directly on the target entity
- **Range Check**: Only works if target is in range (green hover ring)
- **Single Damage**: Only affects the clicked entity

#### **AoE Spells (Burning Hands):**
- **Ground Click Enabled**: Click anywhere on the ground when yellow targets are visible
- **Auto-Target All**: Automatically affects ALL entities with yellow rings
- **Multi-Damage**: Staggered damage for all affected entities

### 🖱️ **Ground Click Detection System**
```typescript
const handleGroundPointerClick = useCallback((event: any) => {
  if (!selectedSpell || !spellMeta[selectedSpell]) return;
  
  const spell = spellMeta[selectedSpell];
  const plan = planFromMeta(spell, selectedSpell);
  
  // Only handle AoE spells when there are affected entities
  if (plan.targeting === 'cone' && affectedEntities.length > 0) {
    event.stopPropagation();
    
    // Get the click position in world coordinates
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    
    mouse.x = (event.clientX / gl.domElement.clientWidth) * 2 - 1;
    mouse.y = -(event.clientY / gl.domElement.clientHeight) * 2 + 1;
    
    raycaster.setFromCamera(mouse, camera);
    
    // Raycast against the ground plane
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -GROUND_Y);
    const clickPosition = new THREE.Vector3();
    raycaster.ray.intersectPlane(groundPlane, clickPosition);
    
    if (clickPosition) {
      handleGroundClick(clickPosition);
    }
  }
}, [selectedSpell, affectedEntities, handleGroundClick, camera, gl]);
```

### 🎯 **Smart Targeting Logic**
```typescript
// Handle ground clicks for AoE spell casting
const handleGroundClick = useCallback((clickPosition: THREE.Vector3) => {
  if (!selectedSpell || !spellMeta[selectedSpell] || !effectManagerRef.current) return;
  
  const spell = spellMeta[selectedSpell];
  const plan = planFromMeta(spell, selectedSpell);
  
  // Only handle AoE spells and only if there are affected entities
  if (plan.targeting === 'cone' && affectedEntities.length > 0) {
    // Cast spell affecting ALL yellow-ringed entities
    affectedEntities.forEach((affectedId, index) => {
      const affectedEntity = entities.find(e => e.id === affectedId);
      if (affectedEntity?.components.transform) {
        const affectedPos = new THREE.Vector3().copy(affectedEntity.components.transform.position);
        
        // Stagger damage display for multiple targets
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
  }
}, [selectedSpell, affectedEntities, onSpellCast]);
```

### 🎨 **Enhanced User Experience**

#### **Visual Feedback System:**
1. **🟡 Yellow Rings**: Show which entities will be affected by AoE
2. **Ground Click**: Click anywhere when yellow rings are visible
3. **Automatic Casting**: All yellow-ringed entities take damage
4. **Staggered Effects**: Damage appears with 200ms delays for clarity

#### **Spell-Specific Behavior:**
- **Fire Bolt**: Click entity → Single target damage
- **Burning Hands**: Hover entity → Yellow rings appear → Click ground → Multi-target damage

## 🔧 **Technical Implementation**

### **Ground Plane Click Handler**
- **Invisible Mesh**: Added `onClick={handleGroundPointerClick}` to ground plane
- **Raycast Detection**: Converts screen coordinates to world position
- **Conditional Logic**: Only triggers for AoE spells with affected entities

### **Separated Casting Logic**
- **Single Target**: `handleEntityClick` - requires direct entity click
- **AoE Spells**: `handleGroundClick` - accepts any ground click when targets available

### **State Management**
- **affectedEntities**: Tracks which entities have yellow rings
- **Conditional Rendering**: Ground clicks only work when `affectedEntities.length > 0`

## 🎮 **User Experience Flow**

### **For Fire Bolt (Single Target):**
1. **Select Fire Bolt**
2. **Hover enemy** → Green/Red ring (range indication)
3. **Click enemy directly** → Single target effect and damage

### **For Burning Hands (AoE):**
1. **Select Burning Hands**
2. **Hover enemy** → **Yellow rings appear on ALL affected entities**
3. **Click anywhere on ground** → **All yellow-ringed entities take damage**
4. **Staggered damage numbers** appear on all affected targets

## 🚀 **Result**

The system now provides **intuitive spell casting**:

✅ **Logical Interaction** - AoE spells work with ground clicks, not entity clicks
✅ **Clear Visual Feedback** - Yellow rings indicate what will be affected
✅ **Flexible Targeting** - Click anywhere when targets are available
✅ **Multi-Target Support** - All affected entities take damage simultaneously
✅ **Professional UX** - Matches expectations from tactical RPG games

### **Demo Scenario:**
1. **Select "Burning Hands"**
2. **Hover over first goblin**
3. **See yellow rings on both goblins** (if positioned correctly)
4. **Click anywhere on the ground**
5. **Watch both goblins take damage with staggered timing**

**Perfect for tactical combat! The system now behaves exactly as expected for both single-target and AoE spells.** 🔥⚡👥
