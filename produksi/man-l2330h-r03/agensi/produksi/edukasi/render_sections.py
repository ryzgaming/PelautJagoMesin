"""Draw measured planar intersections of the Blender-imported GLBs, not a design sketch."""
import argparse,json
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.collections import LineCollection
from matplotlib.lines import Line2D
p=argparse.ArgumentParser();p.add_argument('sections',type=Path);p.add_argument('output',type=Path);a=p.parse_args()
d=json.loads(a.sections.read_text())
fig,axes=plt.subplots(3,4,figsize=(15.6,9),facecolor='#0e1620')
colors={'head':'#9aadc0','liner':'#56d9f4','gasket':'#74d58b','ring':'#ffb358','flame':'#8a82b9'}
for i in range(6):
  for col,stage in enumerate(('before','after')):
    ax=axes[i//2,i%2*2+col];ax.set_facecolor('#172433');row=d[stage][i]
    for key,lines in row['sections'].items():
      points=[[(1000*(x-row['x_m']),1000*(z-1.715)) for x,z in pair] for pair in lines]
      ax.add_collection(LineCollection(points,colors=colors[key],linewidths=2.5 if key=='ring' else 1.05,zorder=4 if key=='ring' else 2))
    ax.set_xlim(110,150);ax.set_ylim(-75,24);ax.grid(alpha=.14)
    ax.axhline(0,color='#577286',ls='--',lw=.7)
    ax.set_title(f'Silinder {i+1}  •  '+('R02 asli' if col==0 else 'R03 kandidat'),color='#dce9f6',fontsize=12)
    for s in ax.spines.values():s.set_color('#4f6377')
    ax.tick_params(colors='#acbdcc',labelsize=8)
    if i%2==0 and col==0:ax.set_ylabel('Tinggi dari bibir liner (mm)',color='#acbdcc',fontsize=9)
    if i>=4: ax.set_xlabel('Radius dari pusat liner (mm)',color='#acbdcc',fontsize=9)
fig.suptitle('MAN L23/30H Mk3  |  Potongan mesh aktual keenam silinder',color='#f0f7ff',fontsize=21,y=.98,weight='bold')
fig.text(.5,.936,'R03 edukasi: ring duduk pada flange liner dan muka kepala. Ukuran dan profil dudukan adalah estimasi.',ha='center',color='#c6d3df',fontsize=12)
fig.legend([Line2D([],[],color=c,lw=2.8) for c in colors.values()],['Kepala','Liner','Gasket','Sealing ring','Flame ring'],loc='lower center',ncol=5,labelcolor='#dce9f6',frameon=False,bbox_to_anchor=(.5,.015))
fig.subplots_adjust(top=.88,bottom=.10,left=.07,right=.982,wspace=.25,hspace=.43)
fig.savefig(a.output,dpi=150,facecolor=fig.get_facecolor())
