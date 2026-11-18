import { Image } from '@react-pdf/renderer'
import { LOGO_DATA_URI } from './logoData'

export default function LogoPdf({ size = 34 }: { size?: number }) {
  return <Image src={LOGO_DATA_URI} style={{ width: size, height: size, objectFit: 'contain' }} />
}
