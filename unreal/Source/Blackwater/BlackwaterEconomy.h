#pragma once
#include "CoreMinimal.h"
namespace BWEconomy
{
    using FStock=TMap<FName,int32>;
    inline bool CanPay(const FStock& Bag,const FStock& Base,const FStock& Cost,bool bAtBase)
    {
        for(const auto& P:Cost)
            if(P.Value<0||int64(Bag.FindRef(P.Key))+(bAtBase?int64(Base.FindRef(P.Key)):0)<P.Value)return false;
        return true;
    }
    inline bool Pay(FStock& Bag,FStock& Base,const FStock& Cost,bool bAtBase)
    {
        if(!CanPay(Bag,Base,Cost,bAtBase))return false;
        for(const auto& P:Cost)
        {
            if(!P.Value)continue;
            const int32 Taken=FMath::Min(Bag.FindRef(P.Key),P.Value);
            Bag.FindOrAdd(P.Key)-=Taken;
            if(Taken<P.Value)Base.FindOrAdd(P.Key)-=P.Value-Taken;
        }
        return true;
    }
    inline void Transfer(FStock& From,FStock& To)
    {
        for(auto& P:From)
        {
            if(P.Key==FName(TEXT("bands"))||P.Value<=0)continue;
            To.FindOrAdd(P.Key)+=P.Value;
            P.Value=0;
        }
    }
}
