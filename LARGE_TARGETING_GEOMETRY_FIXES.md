# Large Targeting Geometry Fixes

## 🎯 Issue Identified

The large geometric shapes (semi-transparent planes/squares) from the targeting preview system were **completely covering the caster** during spell casting. These crude, blocky shapes were lingering from the `buildVisualMeshes` function and not being properly cleared when spells started casting.

Looking at the burning hands image, the caster model was completely hidden under these large white/orange geometric planes.

## 🔧 Fixes Applied

### 1. **Enhanced TargetingVisuals Component**

**Problem**: The TargetingVisuals component wasn't properly clearing large geometric shapes when casting began.

**Solution**: Added multiple layers of clearing logic:

```typescript
// IMMEDIATELY clear all targeting visuals when casting starts
const visualMeshes = useMemo(() => {
  if (!targetingPreview || targetingState === 'casting') return [];
  // ... rest of logic
}, [targetingPreview, targetingState]);

// Force cleanup when casting starts
useEffect(() => {
  if (targetingState === 'casting' && meshesRef.current) {
    // Clear all children from the group
    while (meshesRef.current.children.length > 0) {
      const child = meshesRef.current.children[0];
      meshesRef.current.remove(child);
      
      // Dispose of geometry and materials
      if (child instanceof THREE.Mesh) {
        child.geometry?.dispose();
        if (Array.isArray(child.material)) {
          child.material.forEach(mat => mat.dispose());
        } else {
          child.material?.dispose();
        }
      }
    }
  }
}, [targetingState]);
```

### 2. **Multiple Clearing Points**

**Problem**: Targeting preview was only cleared at casting start, leaving room for visual artifacts.

**Solution**: Added clearing at multiple stages:

1. **On Target Confirmation**: Clear preview when target is confirmed (before casting)
2. **On Cast Start**: Clear preview immediately when `executeCast()` begins
3. **On State Change**: Clear when `targetingState` becomes 'casting'

```typescript
// Clear targeting preview on confirm to reduce visual clutter
if (targetingState === 'idle') {
  setSelectedTarget(entityId);
  setTargetingState('confirmed');
  // ... setup confirmed target
  setTargetingPreview(null); // Clear here
}

// AND also clear at cast start
const executeCast = useCallback(() => {
  setTargetingPreview(null); // Clear here too
  setTargetingState('casting');
  // ... rest of casting logic
```

### 3. **Proper Three.js Cleanup**

**Problem**: Three.js objects weren't being properly disposed, potentially causing memory leaks.

**Solution**: Added proper geometry and material disposal:

```typescript
// Dispose of geometry and materials
if (child instanceof THREE.Mesh) {
  child.geometry?.dispose();
  if (Array.isArray(child.material)) {
    child.material.forEach(mat => mat.dispose());
  } else {
    child.material?.dispose();
  }
}
```

### 4. **State-Based Rendering**

**Problem**: React's useMemo wasn't properly responding to state changes.

**Solution**: Made the TargetingVisuals component aware of `targetingState`:

```typescript
// Pass targetingState to TargetingVisuals
<TargetingVisuals 
  targetingPreview={targetingPreview} 
  targetingState={targetingState} 
/>
```

## ✅ Results

### Before (Caster Covered)
- ❌ Large white/orange geometric planes covered the caster completely
- ❌ Crude, blocky targeting shapes lingered during casting
- ❌ Caster model was invisible under the geometric shapes
- ❌ Visual artifacts remained throughout spell animation

### After (Clean Visuals)
- ✅ **Caster Visible**: No geometric shapes covering the character
- ✅ **Clean Transitions**: Targeting preview disappears immediately
- ✅ **Professional Appearance**: No crude geometric artifacts
- ✅ **Proper Cleanup**: Three.js objects disposed correctly
- ✅ **Memory Efficient**: No lingering objects or memory leaks

## 🎮 Visual Flow

```
Before:
Target Selection: [Preview Shapes Visible]
Target Confirmed: [Preview Shapes Still Visible] 
Spell Casting:    [LARGE SHAPES COVERING CASTER] ❌

After:
Target Selection: [Preview Shapes Visible]
Target Confirmed: [Preview Cleared] ✅
Spell Casting:    [Clean Particle Effects] ✅
```

## 📊 Clearing Timeline

```
1. User Confirms Target    → setTargetingPreview(null)
2. executeCast() Starts    → setTargetingPreview(null) (double safety)
3. targetingState='casting' → visualMeshes = [] (useMemo)
4. useEffect Triggers      → Force cleanup of Three.js objects
```

## 🔍 Files Modified

- `src/components/SpellScene.tsx`: Enhanced TargetingVisuals component with proper clearing logic

---

*The large geometric shapes no longer cover the caster! All targeting visuals now clear properly when spell casting begins. 🔥✨*
