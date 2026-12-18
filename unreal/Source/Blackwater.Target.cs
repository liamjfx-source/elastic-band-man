using UnrealBuildTool;
using System.Collections.Generic;
public class BlackwaterTarget : TargetRules
{
    public BlackwaterTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Game;
        DefaultBuildSettings = BuildSettingsVersion.Latest;
        IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
        ExtraModuleNames.Add("Blackwater");
    }
}
