import { useEffect, useMemo, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { WebView } from "react-native-webview";
import type { Story } from "@/core/types";
import { buildMapHtml } from "./mapHtml";
import { colors } from "@/theme/tokens";

type Props = {
  story: Story;
  progress: number;
};

/** Native map: MapLibre inside WebView. Web uses `StoryMap.web.tsx`. */
export function StoryMap({ story, progress }: Props) {
  const html = useMemo(() => buildMapHtml(story), [story]);
  const webRef = useRef<WebView>(null);

  useEffect(() => {
    const msg = JSON.stringify({ type: "progress", t: progress });
    webRef.current?.postMessage(msg);
  }, [progress]);

  return (
    <View style={styles.fill}>
      <WebView
        ref={webRef}
        originWhitelist={["*"]}
        source={{ html }}
        style={styles.fill}
        onMessage={() => undefined}
        allowFileAccess
        mixedContentMode="always"
        setSupportMultipleWindows={false}
        accessibilityLabel="코스 지도"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    backgroundColor: colors.pine,
    overflow: "hidden",
  },
});
