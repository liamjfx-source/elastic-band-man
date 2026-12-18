using UnrealBuildTool;

public class BlackwaterGraphics : ModuleRules
{
    public BlackwaterGraphics(ReadOnlyTargetRules Target) : base(Target)
    {
        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;

        PublicDependencyModuleNames.AddRange(new string[]
        {
            "Core",
            "CoreUObject",
            "Engine",
            "RenderCore",
            "RHI",
            "Json",
            "JsonUtilities",
            "Niagara"
        });

        PrivateDependencyModuleNames.AddRange(new string[]
        {
            "Projects",
            "Renderer"
        });

        if (Target.bBuildEditor)
        {
            PrivateDependencyModuleNames.Add("UnrealEd");
        }
    }
}
