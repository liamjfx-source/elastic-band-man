"""BW-39 isolated GLES2 lighting probe, Linux Mesa EGL, no game save or asset access.
Run: python3 tests/bw39_reviewed_lighting_probe.py
This compiles and samples the actual added shader snippets, not the complete game.
"""
import ctypes as C
import os
import re
from pathlib import Path
os.environ.setdefault('EGL_PLATFORM','surfaceless')
os.environ.setdefault('LIBGL_ALWAYS_SOFTWARE','1')
src=(Path(__file__).resolve().parents[1]/'source.html').read_text()
block=src.split('function bwWorldLightingFragment(original){',1)[1].split('const fsWorld=',1)[0]
shadow=re.search(r'if\(uBWShadowFeet\.w>0\.&&!rubber&&!board&&!fluid&&abs\(N\.y\)>\.62\)\{.*?\n  \}',block,re.S).group(0)
wall=re.search(r'if\(!rubber&&!board&&!fluid\)\{.*?\n  \}',block,re.S).group(0)
I=C.c_int;U=C.c_uint;F=C.c_float;P=C.c_void_p;B=C.c_ubyte;S=C.c_char_p
E=C.CDLL('libEGL.so.1')
def e(name,ret,*args):
    f=getattr(E,name);f.restype=ret;f.argtypes=args;return f
def g(name,ret,*args):
    ptr=e('eglGetProcAddress',P,S)(name.encode());assert ptr,name
    return C.CFUNCTYPE(ret,*args)(ptr)
d=e('eglGetDisplay',P,P)(None);a=I();b=I()
assert e('eglInitialize',U,P,C.POINTER(I),C.POINTER(I))(d,C.byref(a),C.byref(b))
assert e('eglBindAPI',U,U)(0x30A0)
attrs=(I*13)(0x3033,1,0x3040,4,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3038)
cfg=P();n=I()
assert e('eglChooseConfig',U,P,C.POINTER(I),C.POINTER(P),I,C.POINTER(I))(d,attrs,C.byref(cfg),1,C.byref(n)) and n.value
surface=e('eglCreatePbufferSurface',P,P,P,C.POINTER(I))(d,cfg,(I*5)(0x3057,1,0x3056,1,0x3038))
ctx=e('eglCreateContext',P,P,P,P,C.POINTER(I))(d,cfg,None,(I*3)(0x3098,2,0x3038))
assert surface and ctx and e('eglMakeCurrent',U,P,P,P,P)(d,surface,surface,ctx)
def shader(kind,code):
    s=g('glCreateShader',U,U)(kind);ss=S(code.encode())
    g('glShaderSource',None,U,I,C.POINTER(S),C.POINTER(I))(s,1,C.byref(ss),None)
    g('glCompileShader',None,U)(s);ok=I()
    g('glGetShaderiv',None,U,U,C.POINTER(I))(s,0x8B81,C.byref(ok))
    log=C.create_string_buffer(8192);g('glGetShaderInfoLog',None,U,I,C.POINTER(I),P)(s,8192,None,log)
    assert ok.value,log.value
    return s
vs=shader(0x8B31,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')
fs=shader(0x8B30,'''precision mediump float;
uniform vec4 uBWShadowFeet;uniform vec3 P,N;uniform float uSurface,day,pool,material,mode;
void main(){bool rubber=material==2.;bool board=material==6.;bool fluid=material==5.;vec3 c=vec3(.8),light=vec3(.2);'''+shadow+'\n'+wall+'\ngl_FragColor=vec4(mode==0.?c:light,1.);}')
p=g('glCreateProgram',U)();attach=g('glAttachShader',None,U,U)
attach(p,vs);attach(p,fs);g('glLinkProgram',None,U)(p);ok=I()
g('glGetProgramiv',None,U,U,C.POINTER(I))(p,0x8B82,C.byref(ok));assert ok.value
g('glUseProgram',None,U)(p)
loc=g('glGetAttribLocation',I,U,S)(p,b'a');g('glEnableVertexAttribArray',None,U)(loc)
v=(F*6)(-1,-1,3,-1,-1,3)
g('glVertexAttribPointer',None,U,I,U,B,I,P)(loc,2,0x1406,0,0,C.cast(v,P))
g('glViewport',None,I,I,I,I)(0,0,1,1)
ul=g('glGetUniformLocation',I,U,S);u3=g('glUniform3f',None,I,F,F,F);u1=g('glUniform1f',None,I,F)
def sample(point=(0,0,0),feet=(0,0,0,1),normal=(0,1,0),surface=1,day=1,pool=.25,material=0,mode=0):
    for k,x in [('P',point),('N',normal)]:u3(ul(p,k.encode()),*x)
    x,h,z,show=feet
    fade=max(0,min(1,(h-2)/7))
    a=.30*max(0,min(1,(day-.18)/.82))*(1-fade*fade*(3-2*fade))*show*surface
    g('glUniform4f',None,I,F,F,F,F)(ul(p,b'uBWShadowFeet'),x+1.05*(.35+h),z+1.73*(.35+h),1/(1.25+.06*h),a)
    for k,x in [('uSurface',surface),('day',day),('pool',pool),('material',material),('mode',mode)]:u1(ul(p,k.encode()),x)
    g('glDrawArrays',None,U,I,I)(4,0,3);out=(B*4)()
    g('glReadPixels',None,I,I,I,I,U,U,P)(0,0,1,1,0x1908,0x1401,out)
    assert g('glGetError',U)()==0
    return tuple(out)
c=(1.05*.35,0,1.73*.35);o=sample(point=(10,0,10));s=sample(point=c)
r=sample(point=(1.05*3.35,0,1.73*3.35),feet=(0,3,0,1))
w=sample(mode=1,day=0,normal=(1,0,0));wd=sample(mode=1,normal=(1,0,0));floor=sample(mode=1,day=0)
assert s[0]<o[0]-40
assert sample(point=c,feet=(0,0,0,0))==o
assert sample(point=(0,0,0))[0]<o[0]
assert sample(point=(120,0,120))==o
for kw in [dict(day=0),dict(day=.18),dict(surface=0),dict(material=2),dict(material=6),dict(material=5),dict(normal=(1,0,0))]:
    assert sample(point=c,**kw)==o,kw
assert sample(point=(1.05*9.35,0,1.73*9.35),feet=(0,9,0,1))==o
assert s[0]<r[0]<o[0]
assert w[0]>wd[0]>floor[0] and w[0]>w[1]>w[2]
assert floor==sample(mode=1,day=0,normal=(1,0,0),material=6)==sample(mode=1,day=0,normal=(1,0,0),pool=0)
print('Isolated EGL/GLES2 shader pixel probe passed',dict(shadow=s,unshadowed=o,raised=r,wallNight=w,wallDay=wd,floor=floor))
