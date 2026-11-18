import { Circle, Line, Polygon, Rect, Svg, G } from '@react-pdf/renderer'

export default function LogoPdf({ size = 34 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Rect width={48} height={48} rx={10} fill="#3a6f43" />
      <Line x1={32.0} y1={17.0} x2={35.5} y2={17.0} stroke="#e3b04f" strokeWidth={2} strokeLinecap="round" /><Line x1={29.66} y1={22.66} x2={32.13} y2={25.13} stroke="#e3b04f" strokeWidth={2} strokeLinecap="round" /><Line x1={18.34} y1={22.66} x2={15.87} y2={25.13} stroke="#e3b04f" strokeWidth={2} strokeLinecap="round" /><Line x1={16.0} y1={17.0} x2={12.5} y2={17.0} stroke="#e3b04f" strokeWidth={2} strokeLinecap="round" /><Line x1={18.34} y1={11.34} x2={15.87} y2={8.87} stroke="#e3b04f" strokeWidth={2} strokeLinecap="round" /><Line x1={24.0} y1={9.0} x2={24.0} y2={5.5} stroke="#e3b04f" strokeWidth={2} strokeLinecap="round" /><Line x1={29.66} y1={11.34} x2={32.13} y2={8.87} stroke="#e3b04f" strokeWidth={2} strokeLinecap="round" />
      <Circle cx={24} cy={17} r={5.2} fill="#e3b04f" />
      <Polygon points="8,43 40,43 36,28 12,28" fill="#ffffff" />
      <G stroke="#3a6f43" strokeWidth={1.4}>
        <Line x1={22.7} y1={28} x2={21.3} y2={43} /><Line x1={25.3} y1={28} x2={26.7} y2={43} /><Line x1={10} y1={35.5} x2={38} y2={35.5} />
      </G>
    </Svg>
  )
}
