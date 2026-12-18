#pragma once
#include "CoreMinimal.h"

class UMaterialInstanceDynamic;
class UMaterialInterface;
class UWorld;

// Physically-inspired mobile-friendly surface presets shared across preview and
// future imported world passes (coordinate with Dot / UE-DOT-03 and BW-UE-GFX-01).
enum class EBWSurfaceKind : uint8
{
    MatteBrick = 0,
    Concrete,
    WetAsphalt,
    WindowGlass,
    LitWindowGlass,
    IndustrialMetal,
    WoodTimber,
    PineFoliage,
    CaveRock,
    EmissiveWarm,
    EmissiveSign,
    ChemicalOZ13
};

struct FBWSurfaceDefaults
{
    float Roughness = 0.8f;
    float Metallic = 0.0f;
    float Specular = 0.4f;
    float EmissiveStrength = 0.0f;
    float WeatheringAmount = 0.0f;
    bool bTwoSided = false;
    bool bAnimatedRipples = false;
};

FBWSurfaceDefaults BlackwaterSurfaceDefaults(EBWSurfaceKind Kind);

// Creates a cached master material (in Editor) or clean fallback MID for the given
// surface kind and sRGB/linear base tint. Mobile-Forward safe (no heavy 3D noise).
UMaterialInstanceDynamic* BlackwaterCreateSurfaceMID(UObject* Outer, EBWSurfaceKind Kind, const FLinearColor& Tint, UMaterialInterface* Fallback = nullptr);

// Spawns Blackwater's dusk/overcast survival-horror lighting rig (DirectionalLight,
// SkyAtmosphere, SkyLight, ExponentialHeightFog, unbound PostProcessVolume) if absent.
void BlackwaterEnsureAtmosphereRig(UWorld* World, const FVector& Origin);
