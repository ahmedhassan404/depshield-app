import { TyposquattingWarning } from '@/components/ui/TyposquattingWarning';
interface Props { isTyposquat: boolean; target?: string; similarity?: number; packageName: string; }
export function TyposquattingSection({ isTyposquat, target, similarity, packageName }: Props) {
  if (!isTyposquat || !target) return null;
  return (
    <div style={{ marginBottom: 16 }}>
      <TyposquattingWarning target={target} similarity={similarity ?? 0} packageName={packageName}/>
    </div>
  );
}
