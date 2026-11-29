import json, re
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
v = ROOT / 'frontend/vendor'
groups={'设计与规划':['open-design','mg-styles-15','hallmark'],'二维动画':['two.js','anime','motion','motion-canvas','lottie-web','konva','anidoodle'],'三维与交互':['three.js','aisdk-threejs-starter','hexapod-robot-simulator','Babylon.js','mcp-for-blender','blender','godot'],'素材与视频':['ComfyUI','rembg','Real-ESRGAN','remotion','hyperframes','gifenc']}
scenes=[dict(title=t,caption=c,duration=4,kind=k,color=h,angle=a) for t,c,k,h,a in [('认识货架','观察两层货架与地面箱体，辨认存储区和搬运通道。','3d','#efba70',67),('四步入库','01 收货　　02 核验　　03 分配库位　　04 上架确认','2d','#b4e781',50),('上架前复核','从侧面检查货位，核对标签后再确认上架。','3d','#9ccddd',16)]]
source=(ROOT/'frontend/studio.html').read_text(encoding='utf-8-sig')
libs=[]
for n,f in [('three','three.min.js'),('gifenc','gifenc.esm.js'),('pptxgenjs','pptxgen.bundle.js')]:
 s=(v/n/f).read_text(encoding='utf8')
 if n=='gifenc':s='(function(){'+s[:s.rindex('export{')]+'window.GIF={GIFEncoder:ct,applyPalette:nt,quantize:H};})();'
 lic=next((v/n).glob('LICENSE*')).read_text(encoding='utf8')
 libs.append('<script>/*'+lic.replace('*/','* /')+'*/\n'+re.sub(r'</script',r'<\\/script',s,flags=re.I)+'\n</script>')
out=source.replace('<!--LIBS-->','\n'.join(libs)).replace('=GROUPS','= '+json.dumps(groups,ensure_ascii=False)).replace('>SEED<','>'+json.dumps(dict(project=dict(title='仓储入门 · 从收货到上架',scenes=scenes),player=False),ensure_ascii=False)+'<')
(ROOT/'app/static/index.html').write_text(out,encoding='utf8')

