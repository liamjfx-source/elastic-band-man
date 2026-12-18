#include "ElasticBandVisual.h"
#include "Components/CapsuleComponent.h"
#include "GameFramework/Character.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Misc/Base64.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "Dom/JsonObject.h"
#include "Materials/Material.h"
#include "Engine/Texture2D.h"
#include "ImageUtils.h"
#if WITH_EDITOR
#include "Materials/MaterialExpressionTextureSample.h"
#endif

namespace
{
template<typename T> bool Decode(const FString& Encoded,TArray<T>& Out)
{
    TArray<uint8> Bytes;
    if(!FBase64::Decode(Encoded,Bytes) || Bytes.Num()%sizeof(T)!=0) return false;
    Out.SetNumUninitialized(Bytes.Num()/sizeof(T));
    if(Bytes.Num()) FMemory::Memcpy(Out.GetData(),Bytes.GetData(),Bytes.Num());
    return true;
}
bool DecodeField(const TSharedPtr<FJsonObject>& Obj,const TCHAR* Key,TArray<float>& Out)
{
    FString Value;
    return Obj.IsValid() && Obj->TryGetStringField(Key,Value) && Decode(Value,Out);
}
FVector ToUnreal(const FVector& V){ return FVector(V.Z,-V.X,V.Y); }
constexpr int32 BoneCount=26,FrameWidth=26*16;
}
UElasticBandVisual::UElasticBandVisual(const FObjectInitializer& ObjectInitializer)
    : Super(ObjectInitializer)
{
    PrimaryComponentTick.bCanEverTick=true;
    SetCollisionEnabled(ECollisionEnabled::NoCollision);
    SetCastShadow(true);
    SetVisibility(false);
}
bool UElasticBandVisual::LoadOriginal()
{
    if(bLoaded)return true;
    // Editor preview reads the canonical packed model in the same repository.
    // A future cooked release must stage a compact, validated asset separately.
    FString Html;
    const FString File=FPaths::ConvertRelativePathToFull(FPaths::Combine(FPaths::ProjectDir(),TEXT("../docs/Blackwater-v0.12.7.html")));
    if(!FFileHelper::LoadFileToString(Html,*File))
    {
        UE_LOG(LogTemp,Warning,TEXT("Elastic Band Man: original asset file missing"));
        return false;
    }
    const FString Marker=TEXT("const BLACKWATER_MESH_ASSET");
    const int32 Start=Html.Find(Marker,ESearchCase::CaseSensitive);
    if(Start==INDEX_NONE)return false;
    const int32 Open=Html.Find(TEXT("{"),ESearchCase::CaseSensitive,ESearchDir::FromStart,Start);
    if(Open==INDEX_NONE)return false;
    const int32 End=Html.Find(TEXT("};"),ESearchCase::CaseSensitive,ESearchDir::FromStart,Open);
    if(End==INDEX_NONE)return false;
    TSharedPtr<FJsonObject> Data;
    const TSharedRef<TJsonReader<>> Reader=TJsonReaderFactory<>::Create(Html.Mid(Open,End-Open+1));
    if(!FJsonSerializer::Deserialize(Reader,Data)||!Data.IsValid())return false;
    Html.Empty();
    TArray<float> UVRaw;
    TArray<uint16> Indices;
    FString IndexText;
    if(!DecodeField(Data,TEXT("positions"),Positions)||!DecodeField(Data,TEXT("normals"),SourceNormals)||
       !DecodeField(Data,TEXT("uvs"),UVRaw)||!DecodeField(Data,TEXT("joints"),Joints)||!DecodeField(Data,TEXT("weights"),Weights)||
       !Data->TryGetStringField(TEXT("indices"),IndexText)||!Decode(IndexText,Indices))return false;
    const int32 N=Positions.Num()/3;
    if(N<=0||Positions.Num()!=N*3||SourceNormals.Num()!=N*3||UVRaw.Num()!=N*2||
       Joints.Num()!=N*4||Weights.Num()!=N*4||Indices.Num()%3!=0)return false;
    for(int32 I=0;I<Indices.Num();I+=3)
    {
        if(Indices[I]>=N||Indices[I+1]>=N||Indices[I+2]>=N)return false;
        Triangles.Add(Indices[I]);Triangles.Add(Indices[I+1]);Triangles.Add(Indices[I+2]);
    }
    for(int32 I=0;I<N*4;++I)
    {
        if(!FMath::IsFinite(Joints[I])||Joints[I]<0||Joints[I]>=BoneCount||!FMath::IsFinite(Weights[I])||Weights[I]<0)return false;
    }
    const TSharedPtr<FJsonObject>* ClipObject=nullptr;
    if(!Data->TryGetObjectField(TEXT("clips"),ClipObject)||!ClipObject||!ClipObject->IsValid())return false;
    for(const TCHAR* Name:{TEXT("idle"),TEXT("walk"),TEXT("run"),TEXT("jump")})
    {
        const TSharedPtr<FJsonObject>* Entry=nullptr;
        if(!(*ClipObject)->TryGetObjectField(Name,Entry)||!Entry||!Entry->IsValid())return false;
        FClip Clip;
        double Count=0,Duration=0;
        if(!(*Entry)->TryGetNumberField(TEXT("count"),Count)||!(*Entry)->TryGetNumberField(TEXT("duration"),Duration))return false;
        Clip.Count=static_cast<int32>(Count);Clip.Duration=static_cast<float>(Duration);
        if(Clip.Count<2||Clip.Count>1000||Clip.Duration<=0||!DecodeField(*Entry,TEXT("matrices"),Clip.Matrices)||Clip.Matrices.Num()!=Clip.Count*FrameWidth)return false;
        Clips.Add(Name,MoveTemp(Clip));
    }
    UV.SetNum(N);Posed.SetNum(N);Normals.SetNum(N);
    Colors.Init(FLinearColor::White,N);
    for(int32 I=0;I<N;++I) UV[I]=FVector2D(UVRaw[I*2],UVRaw[I*2+1]);
    // Original base-colour JPEG. An editor-only transient material retains the
    // original UV texture; a cooked release requires a saved, cooked material.
    UMaterialInterface* VisualMaterial=nullptr;
#if WITH_EDITOR
    const TArray<TSharedPtr<FJsonValue>>* Textures=nullptr;
    if(Data->TryGetArrayField(TEXT("textures"),Textures)&&Textures&&Textures->Num()>0)
    {
        FString URI=(*Textures)[0]->AsString();
        int32 Comma=INDEX_NONE; TArray<uint8> JPEG;
        if(URI.FindChar(TCHAR(','),Comma)&&FBase64::Decode(URI.Mid(Comma+1),JPEG))
        {
            if(UTexture2D* Texture=FImageUtils::ImportBufferAsTexture2D(JPEG))
            {
                UMaterial* Material=NewObject<UMaterial>(this);
                UMaterialExpressionTextureSample* Sample=NewObject<UMaterialExpressionTextureSample>(Material);
                Sample->Texture=Texture;
                Sample->SamplerType=SAMPLERTYPE_Color;
                Material->GetExpressionCollection().AddExpression(Sample);
                Material->GetEditorOnlyData()->BaseColor.Connect(0,Sample);
                Material->TwoSided=true;
                Material->PostEditChange();
                VisualMaterial=Material;
            }
        }
    }
#endif
    if(!VisualMaterial)
    {
        UE_LOG(LogTemp,Warning,TEXT("Elastic Band Man: original texture material unavailable, retaining placeholder"));
        return false;
    }
    if(ACharacter* Owner=Cast<ACharacter>(GetOwner()))
        SetRelativeLocation(FVector(0,0,-Owner->GetCapsuleComponent()->GetScaledCapsuleHalfHeight()+9.f));
    CurrentClip=TEXT("idle");
    Pose(Clips.FindChecked(CurrentClip),0,true);
    const TArray<FVector2D> EmptyUV;
    CreateMeshSection_LinearColor(0,Posed,Triangles,Normals,UV,EmptyUV,EmptyUV,EmptyUV,Colors,Tangents,false);
    SetMaterial(0,VisualMaterial);
    SetVisibility(true);
    bLoaded=true;
    UE_LOG(LogTemp,Display,TEXT("Elastic Band Man: original %d vertices and four baked animations loaded"),N);
    return true;
}
void UElasticBandVisual::Pose(const FClip& Clip,float Time,bool Loop)
{
    const float Phase=Loop?FMath::Fmod(Time,Clip.Duration)/Clip.Duration:FMath::Clamp(Time/Clip.Duration,0.f,1.f);
    const float Frame=Phase*(Clip.Count-1);
    const int32 A=FMath::Clamp(FMath::FloorToInt(Frame),0,Clip.Count-1),B=FMath::Min(A+1,Clip.Count-1);
    const float Alpha=Frame-A;
    float Mat[FrameWidth];
    for(int32 I=0;I<FrameWidth;++I)Mat[I]=FMath::Lerp(Clip.Matrices[A*FrameWidth+I],Clip.Matrices[B*FrameWidth+I],Alpha);
    for(int32 I=0;I<Posed.Num();++I)
    {
        FVector P(Positions[I*3],Positions[I*3+1],Positions[I*3+2]);
        FVector N(SourceNormals[I*3],SourceNormals[I*3+1],SourceNormals[I*3+2]);
        FVector Q=FVector::ZeroVector,R=FVector::ZeroVector;
        for(int32 K=0;K<4;++K)
        {
            const float W=Weights[I*4+K];
            if(W<=0)continue;
            const float* M=Mat+static_cast<int32>(Joints[I*4+K])*16;
            Q+=W*FVector(M[0]*P.X+M[4]*P.Y+M[8]*P.Z+M[12],M[1]*P.X+M[5]*P.Y+M[9]*P.Z+M[13],M[2]*P.X+M[6]*P.Y+M[10]*P.Z+M[14]);
            R+=W*FVector(M[0]*N.X+M[4]*N.Y+M[8]*N.Z,M[1]*N.X+M[5]*N.Y+M[9]*N.Z,M[2]*N.X+M[6]*N.Y+M[10]*N.Z);
        }
        // Original idle is approximately 1.96 m tall. Fit the existing capsule
        // and keep its original proportions; collision remains the character capsule.
        Posed[I]=ToUnreal(Q)*87.f;
        Normals[I]=ToUnreal(R).GetSafeNormal();
    }
}
void UElasticBandVisual::TickComponent(float DeltaTime,ELevelTick TickType,FActorComponentTickFunction* Tick)
{
    Super::TickComponent(DeltaTime,TickType,Tick);
    if(!bLoaded)return;
    ACharacter* Owner=Cast<ACharacter>(GetOwner());if(!Owner)return;
    const float Speed=Owner->GetVelocity().Size2D();
    const FString Next=Owner->GetCharacterMovement()->IsFalling()?TEXT("jump"):Speed>570.f?TEXT("run"):Speed>15.f?TEXT("walk"):TEXT("idle");
    if(Next!=CurrentClip){CurrentClip=Next;ClipTime=0;}
    ClipTime+=DeltaTime*(Next==TEXT("walk")?FMath::Clamp(Speed/450.f,.45f,1.35f):1.f);
    Accumulated+=DeltaTime;if(Accumulated<1.f/30.f)return;Accumulated=0;
    const FClip* Clip=Clips.Find(CurrentClip);if(!Clip)return;
    Pose(*Clip,ClipTime,CurrentClip!=TEXT("jump"));
    const TArray<FVector2D> EmptyUV;
    UpdateMeshSection_LinearColor(0,Posed,Normals,UV,EmptyUV,EmptyUV,EmptyUV,Colors,Tangents);
}
