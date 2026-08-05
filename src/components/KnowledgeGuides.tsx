import React, { useState } from "react";
import { BookOpen, HelpCircle, Layers } from "lucide-react";
import { Latex } from "./Latex";

interface KnowledgeGuidesProps {
  slice?: "differential" | "integral";
}

export const KnowledgeGuides: React.FC<KnowledgeGuidesProps> = ({ slice = "differential" }) => {
  const [activeTab, setActiveTab] = useState<"theory" | "experiments">("theory");

  const isDiff = slice === "differential";

  return (
    <div className="bg-white border border-[#E8E4E1] rounded-sm shadow-xs overflow-hidden flex flex-col h-full bg-[#FAF9F7]/30">
      {/* Tab Selector Buttons */}
      <div className="flex border-b border-[#E8E4E1] bg-[#FDFCFB] select-none">
        <button
          onClick={() => setActiveTab("theory")}
          className={`flex-1 py-2.5 px-4 text-[10px] font-bold uppercase tracking-wider text-center border-b-2 transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeTab === "theory"
              ? isDiff 
                ? "border-[#2C3E50] text-[#2C3E50] bg-white"
                : "border-[#E86F00] text-[#E86F00] bg-white"
              : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-gray-50"
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>{isDiff ? "📘 微分学：知识导引" : "📙 积分学：知识导引"}</span>
        </button>
        <button
          onClick={() => setActiveTab("experiments")}
          className={`flex-1 py-2.5 px-4 text-[10px] font-bold uppercase tracking-wider text-center border-b-2 transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeTab === "experiments"
              ? isDiff
                ? "border-[#2C3E50] text-[#2C3E50] bg-white"
                : "border-[#E86F00] text-[#E86F00] bg-white"
              : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-gray-50"
          }`}
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>{isDiff ? "🔬 实验指南：互动探索" : "🧪 实验指南：面积填充"}</span>
        </button>
      </div>

      {/* Tab Content Panels */}
      <div className="flex-1 p-4 md:p-5 overflow-y-auto">
        {activeTab === "theory" ? (
          isDiff ? (
            <div className="space-y-4 text-[#2C3E50] text-xs leading-relaxed">
              {/* Secant and Tangent */}
              <div>
                <h4 className="font-bold text-[#1A1A1A] text-xs mb-1 uppercase tracking-wider flex items-center gap-1">
                  📍 割线差商与瞬时速度
                </h4>
                <p className="text-slate-600">
                  微分学的核心在于探求变动。我们在曲线上选取基准点 <Latex>$A(x_0)$</Latex> 与偏移点 <Latex>$B(x_0 + \Delta x)$</Latex>。连接两点的割线斜率为<strong>平均变化率</strong>：
                </p>
                <div className="my-2 p-2 bg-[#F9F8F7] border border-[#E8E4E1] rounded-xs font-mono text-center text-red-500 text-[10.5px]">
                  <Latex formula="k_{sec} = \frac{\Delta y}{\Delta x} = \frac{f(x_0 + \Delta x) - f(x_0)}{\Delta x}" block />
                </div>
                <p className="text-slate-600">
                  当 <Latex>$\Delta x \to 0$</Latex> 时，点 <Latex>$B$</Latex> 顺着曲线向 <Latex>$A$</Latex> 无限逼近，割线旋转达到其终极姿态 —— <b>切线 (Tangent Line)</b>，其极限斜率就是导数。
                </p>
              </div>

              {/* Error Triangle & o(dx) */}
              <div className="p-3 bg-[#FDFCFB] border-l-2 border-indigo-500 border border-[#E8E4E1] rounded-xs">
                <span className="font-bold text-[#1A1A1A] block mb-1 text-[10.5px] uppercase tracking-wider">
                  📐 局部线性化与「误差三角」
                </span>
                <p className="text-slate-600 text-[11px] leading-normal">
                  在基点 <Latex>$A$</Latex> 的微元邻域内，我们将曲线 <Latex>$f(x)$</Latex> 替换成它的切线近似，由于切线是“直”的，极易计算，这被称为<strong>以直代曲（线性逼近）</strong>。
                </p>
                <p className="text-slate-600 text-[11px] mt-1.5 leading-normal">
                  在绘图区域中，当 <Latex>$\Delta x$</Latex> 不为 0 时，切线与曲线存在一个偏离。我们实时绘制出了这个由切线、水平线 and 曲线包围的<strong>紫灰相间的误差三角 (Error Triangle)</strong>。这个垂直误差高度对应了切线估计值与实际曲线值之间的绝对偏差，即：
                  <span className="font-mono text-[9.5px] text-indigo-700 block my-1 font-bold font-mono">
                    <Latex formula="\text{近似残差} = | f(x_0 + \Delta x) - (f(x_0) + f'(x_0)\Delta x) |" />
                  </span>
                </p>
              </div>

              {/* Quantum Leap info */}
              <div>
                <h4 className="font-bold text-[#1A1A1A] text-xs mb-1 uppercase tracking-wider">
                  ⚡ 极限坍缩的精度提升
                </h4>
                <p className="text-slate-600">
                  随着您将参数递减滑杆向左拖至极限 <Latex>$\Delta x \to 0$</Latex>，这个误差三角将以<strong>比 <Latex>$\Delta x$</Latex> 快得多</strong>的速度缩小。这在数学上被称为<strong>高阶无穷小量 <Latex>$o(\Delta x)$</Latex></strong>。当极限在 <Latex>$\Delta x = 0$</Latex> 处凝聚坍缩时，误差瞬间清零，割线瞬间与切线完美合一。
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4 text-[#2C3E50] text-xs leading-relaxed">
              {/* Partition and Sum */}
              <div>
                <h4 className="font-bold text-[#1A1A1A] text-xs mb-1 uppercase tracking-wider flex items-center gap-1">
                  📍 分割、近似与黎曼和 (Riemann Sum)
                </h4>
                <p className="text-slate-600">
                  定积分的根基在于“积微成著”。为了求出不规则曲线下方围成的面积，我们将闭区间 <Latex>$[a, b]$</Latex> 细分成 <Latex>$N$</Latex> 个等长子区间，每个子区间的宽度记为：
                </p>
                <div className="my-2 p-2 bg-[#F9F8F7] border border-[#E8E4E1] rounded-xs font-mono text-center text-amber-600 text-[10.5px]">
                  <Latex formula="\Delta x = \frac{b - a}{N}" block />
                </div>
                <p className="text-slate-600">
                  在每个子区间中，取特定的高度值 <Latex>$f(x_i^*)$</Latex>，用“直边”矩形来近似小块“曲边”图形。累加这 <Latex>$N$</Latex> 个小矩形的面积，就得到了著名的<b>黎曼求和公式</b>：
                </p>
                <div className="my-2 p-2 bg-[#F9F8F7] border border-[#E8E4E1] rounded-xs font-mono text-center text-blue-600 text-[10.5px]">
                  <Latex formula="I(N) = \sum_{i=1}^{N} f(x_i^*) \Delta x" block />
                </div>
              </div>

              {/* Error analysis and midpoint */}
              <div className="p-3 bg-[#FDFCFB] border-l-2 border-[#E67E22] border border-[#E8E4E1] rounded-xs">
                <span className="font-bold text-[#1A1A1A] block mb-1 text-[10.5px] uppercase tracking-wider flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-[#E67E22]" /> 误差对消与中点法 (Midpoint Correction)
                </span>
                <p className="text-slate-600 text-[11px] leading-normal font-medium">
                  由于曲线本身的起伏：
                </p>
                <ul className="list-disc pl-4 text-slate-500 text-[10.5px] mt-1 space-y-1.5">
                  <li><b>左端点法 (Left Sum)</b> 与 <b>右端点法 (Right Sum)</b>：分别在曲线递增或递减段造成单一的「空缺」或「凸出」，误差呈 <Latex>$O(\Delta x)$</Latex> 的一阶收敛，精度衰减慢。</li>
                  <li><b>中点法 (Midpoint Sum)</b>：取区间中点的函数值作为高度。此时，单侧超出的矩形面积与另一侧亏空的面积<strong>天然在局部上产生完美的对称冲减消融</strong>！误差呈现为 <Latex>$O(\Delta x^2)$</Latex> 的二阶收敛，精度呈现质的飞跃！</li>
                </ul>
              </div>

              {/* Infinite partition limits */}
              <div>
                <h4 className="font-bold text-[#1A1A1A] text-xs mb-1 uppercase tracking-wider flex items-center gap-1">
                  ✨ 极限铸就连续 (N &rarr; &infin; Area Convergence)
                </h4>
                <p className="text-slate-600">
                  随着等分割数 <Latex>$N$</Latex> 在本实验中被我们推向极限 (<Latex>$N \to 150$</Latex>，并在数学上限上无限细分)，每一个子区间宽度 <Latex>$\Delta x \to 0$</Latex>。错落有致的锯齿状阶梯，在微观视野中会被彻底连缀、咬合、拼贴。黎曼和的极限值完全合流汇聚并恒等于真实精确的定积分解析值：
                </p>
                <div className="my-2 p-2 bg-[#F9F8F7] border border-[#E8E4E1] rounded-xs font-mono text-center text-emerald-600 text-[10.5px] font-bold">
                  <Latex formula="\lim_{N \to \infty} \sum_{i=1}^{N} f(x_i^*) \Delta x = \int_a^b f(x) \, dx" block />
                </div>
              </div>
            </div>
          )
        ) : (
          isDiff ? (
            <div className="space-y-4 text-[#2C3E50] text-xs leading-relaxed">
              <h4 className="font-bold text-[#1A1A1A] text-xs mb-1.5 uppercase tracking-wider flex items-center gap-1">
                🛠️ 割线逼近与瞬时导数实验指南：
              </h4>

              <div className="space-y-3">
                {/* Exp 1 */}
                <div className="p-3 bg-blue-50/20 border border-blue-200/50 rounded-xs">
                  <span className="font-bold text-blue-900 block mb-1 text-[11px] flex items-center gap-1">
                    实验一：观测线性逼近 (经典光滑三次曲线)
                  </span>
                  <p className="text-slate-600 text-[11px] leading-normal">
                    1. 选择数学模型：<span className="font-mono text-rose-500 font-bold"><Latex>$x^3 - 3x$</Latex></span>。<br />
                    2. 缓缓往左拖曳 <Latex>$\Delta x</Latex> 宽度使其变小。<br />
                    3. 盯紧绘图区。观察<strong>紫色误差三角</strong>是如何飞速缩水、并呈二次方衰减般快速融化消失的过程，直观领悟线性代曲的卓越精度。<br />
                    4. 打开右下方的<strong>数字显微镜 (Zoom)</strong>，在极致微米级焦距里体验曲线被无限“拉直”的视觉奇迹。
                  </p>
                </div>

                {/* Exp 2 */}
                <div className="p-3 bg-amber-50/20 border border-amber-200/50 rounded-xs">
                  <span className="font-bold text-amber-900 block mb-1 text-[11px] flex items-center gap-1">
                    实验二：撞击绝对值奇异尖点 (不可导极点)
                  </span>
                  <p className="text-slate-600 text-[11px] leading-normal">
                    1. 切换选择函数为 <span className="font-mono text-rose-500 font-bold"><Latex>$|x|$</Latex> 绝对值</span>，定位基准点至 <span className="font-mono"><Latex>$x_0 = 0.0$</Latex></span>。<br />
                    2. 此时无论你如何移动差商滑杆，或在显微镜里放大多少倍，硬邦邦的尖折点永远伫立在眼前。<br />
                    3. 观察左极限斜率永远是 <Latex>$-1$</Latex>，右极限斜率永远是 <Latex>$+1$</Latex>。它们由于各执一端无法重合，导致尖点处没有良定义切线（不可导）。
                  </p>
                </div>

                {/* Exp 3 */}
                <div className="p-3 bg-purple-50/20 border border-purple-200/50 rounded-xs">
                  <span className="font-bold text-purple-900 block mb-1 text-[11px] flex items-center gap-1">
                    实验三：深入无限正弦震荡 (拓扑视界黑洞)
                  </span>
                  <p className="text-slate-600 text-[11px] leading-normal">
                    1. 选择极具奇异性的 <span className="font-mono text-rose-500 font-bold"><Latex>$\sin(1/x)$</Latex> 高频振荡曲线</span>，精确定位至其核心零点 <span className="font-mono"><Latex>$x_0 = 0.0$</Latex></span>。<br />
                    2. 随着 <Latex>$\Delta x$</Latex> 微小波动，对应割线的斜率因两边函数极速抖动而在正负无穷之间横跳振荡。<br />
                    3. 极限由于发散而根本无法存在。点击右下角的 <strong>AI 诊断解答</strong> 按钮，或者上拉切片栏至 <strong>AI 洞察助手</strong> 互动探讨其中的解析秘密。
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4 text-[#2C3E50] text-xs leading-relaxed">
              <h4 className="font-bold text-[#1A1A1A] text-xs mb-1.5 uppercase tracking-wider flex items-center gap-1">
                🧪 黎曼求和与误差消融实验指南：
              </h4>

              <div className="space-y-3">
                {/* Exp 1 */}
                <div className="p-3 bg-amber-50/25 border border-amber-200/50 rounded-xs">
                  <span className="font-bold text-amber-900 block mb-1 text-[11.5px] flex items-center gap-1">
                    实验一：观察区间等分 N &quot;粗糙阶梯&quot; 对照
                  </span>
                  <p className="text-slate-600 text-[11px] leading-normal">
                    1. 设定等份数 $N = 4$，此时在画布中能清晰看到由于分割过粗带来的巨大锯齿误差块（盈余或亏空）。<br />
                    2. 观察柱状图和下方的误差度量指标，理解为什么小分割数无法实现精确定积分面积精确重合。<br />
                    3. 切换左端点、右端点求和，留意矩形在这类曲线凹凸处是如何造成偏大或偏小估计的。
                  </p>
                </div>

                {/* Exp 2 */}
                <div className="p-3 bg-emerald-50/25 border border-emerald-200/50 rounded-xs">
                  <span className="font-bold text-emerald-900 block mb-1 text-[11.5px] flex items-center gap-1">
                    实验二：探求中点求和 (Midpoint) 的「正负盈缺对消」
                  </span>
                  <p className="text-slate-600 text-[11px] leading-normal">
                    1. 保持较低等份 $N = 4$，切换至第二个预设或直接设置求和端点为 <b>中点求和</b>。<br />
                    2. 观察每个矩形的顶边边缘：它以子区间中心点的数值做高度，使得左侧突出曲线（盈余）而右侧凹陷于曲线内（空缺）。<br />
                    3. 在总和计算中，<b>突出面积</b>与<b>凹陷漏算</b>在每一步间相互抵消，发生不可思议的「局部对消补偿」！绝对偏差立刻滑落数十倍（相对精确率大幅度提升）。
                  </p>
                </div>

                {/* Exp 3 */}
                <div className="p-3 bg-indigo-50/25 border border-indigo-200/50 rounded-xs">
                  <span className="font-bold text-indigo-900 block mb-1 text-[11.5px] flex items-center gap-1">
                    实验三：动态见证 N &rarr; &infin; 潮汐淹没的「合流极限界」
                  </span>
                  <p className="text-slate-600 text-[11px] leading-normal">
                    1. 选择第四个预设 <b>「极限风暴：动态跃迁演习」</b> 或按钮，开启自动快速倍增 N 动画。<br />
                    2. 观察柱体在画布中由于极扁、极密，最终连缀汇集成一条无缝贴合曲线的温润流，下方误差绝对偏差飞速逼近 0。<br />
                    3. 最终，当 N 趋于无穷，锯齿棱角融化殆尽，面积之和无缝拟合精度达到 100%。
                  </p>
                </div>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
};
