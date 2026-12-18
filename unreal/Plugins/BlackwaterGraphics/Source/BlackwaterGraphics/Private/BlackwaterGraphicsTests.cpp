#include "BlackwaterAtmosphereSettings.h"
#include "BlackwaterMaterialLibrary.h"
#include "Misc/AutomationTest.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"

#if WITH_DEV_AUTOMATION_TESTS

namespace BWGfxTest
{
    static FString FindRepoUnrealFile(const FString& Relative)
    {
        // When running under the Unreal project, Data lives next to the uproject.
        const FString A = FPaths::ConvertRelativePathToFull(FPaths::Combine(FPaths::ProjectDir(), Relative));
        if (FPaths::FileExists(A)) return A;
        const FString B = FPaths::ConvertRelativePathToFull(FPaths::Combine(FPaths::ProjectDir(), TEXT(".."), Relative));
        if (FPaths::FileExists(B)) return B;
        return A;
    }
}

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FBWPbrCatalogTest, "Blackwater.Graphics.PBRCatalog", EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)
bool FBWPbrCatalogTest::RunTest(const FString& Parameters)
{
    UBlackwaterMaterialLibrary* Lib = NewObject<UBlackwaterMaterialLibrary>();
    FString Error;
    const FString Path = BWGfxTest::FindRepoUnrealFile(TEXT("Data/Graphics/PBRMaterialCatalog.json"));
    TestTrue(TEXT("PBR catalog exists"), FPaths::FileExists(Path));
    TestTrue(TEXT("PBR catalog loads"), Lib->LoadFromJsonFile(Path, Error));
    TestTrue(TEXT("load error empty"), Error.IsEmpty());
    TestTrue(TEXT("has recipes"), Lib->GetRecipes().Num() >= 8);

    FBWPbrMaterialRecipe Rubber;
    TestTrue(TEXT("rubber_band recipe"), Lib->FindRecipe(TEXT("rubber_band"), Rubber));
    TestTrue(TEXT("rubber not metallic"), Rubber.Metallic < 0.2f);
    TestTrue(TEXT("rubber colorful"), Rubber.BaseColor.R > 0.4f || Rubber.BaseColor.G > 0.4f || Rubber.BaseColor.B > 0.4f);

    FBWPbrMaterialRecipe Toxic;
    TestTrue(TEXT("oz13_pool recipe"), Lib->FindRecipe(TEXT("oz13_pool"), Toxic));
    TestTrue(TEXT("oz13 emissive"), Toxic.EmissiveIntensity > 0.5f);
    TestEqual(TEXT("oz13 green dominance"), Toxic.BaseColor.G > Toxic.BaseColor.R && Toxic.BaseColor.G > Toxic.BaseColor.B, true);
    return true;
}

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FBWAtmosphereCatalogTest, "Blackwater.Graphics.AtmosphereScalability", EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)
bool FBWAtmosphereCatalogTest::RunTest(const FString& Parameters)
{
    UBlackwaterAtmosphereLibrary* Lib = NewObject<UBlackwaterAtmosphereLibrary>();
    FString Json, Error;
    const FString Path = BWGfxTest::FindRepoUnrealFile(TEXT("Data/Graphics/AtmosphereScalability.json"));
    TestTrue(TEXT("atmosphere file exists"), FFileHelper::LoadFileToString(Json, *Path));
    TestTrue(TEXT("atmosphere loads"), Lib->LoadProfilesFromJson(Json, Error));
    TestTrue(TEXT("atmo error empty"), Error.IsEmpty());

    FBWAtmosphereProfile Cave;
    TestTrue(TEXT("chemical_cave profile"), Lib->FindAtmosphere(TEXT("chemical_cave"), Cave));
    TestTrue(TEXT("cave veil"), Cave.ChemicalVeil > 0.2f);
    TestTrue(TEXT("cave fog denser than day"), Cave.FogDensity > 0.02f);

    FBWScalabilityProfile Mobile;
    TestTrue(TEXT("mobile_medium"), Lib->FindScalability(EBWGraphicsQualityTier::MobileMedium, Mobile));
    TestTrue(TEXT("mobile prefers forward"), Mobile.bMobileForwardPreferred);
    TestFalse(TEXT("mobile disables lumen"), Mobile.bAllowLumen);
    TestFalse(TEXT("mobile disables nanite"), Mobile.bAllowNanite);

    FBWScalabilityProfile Epic;
    TestTrue(TEXT("desktop_epic"), Lib->FindScalability(EBWGraphicsQualityTier::DesktopEpic, Epic));
    TestTrue(TEXT("epic may enable lumen"), Epic.bAllowLumen);
    return true;
}

#endif
