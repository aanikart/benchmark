import { Image } from "react-native";

const light = require("../../assets/images/splash-icon.png");
const dark = require("../../assets/images/splash-icon-dark.png");
const size = { width: 128, height: 128 };

// Let the browser paint the correct mark directly from the server-rendered HTML.
export function BenchmarkSplash() {
  return (
    <div className="benchmark-launch" role="img" aria-label="Loading Benchmark">
      <style>{`
        .benchmark-launch { flex: 1; display: grid; place-items: center; background: #F3EFE5; }
        .benchmark-launch .night { display: none; }
        @media (prefers-color-scheme: dark) {
          .benchmark-launch { background: #142C23; }
          .benchmark-launch .day { display: none; }
          .benchmark-launch .night { display: block; }
        }
      `}</style>
      <div className="day" aria-hidden="true"><Image source={light} defaultSource={light} style={size} /></div>
      <div className="night" aria-hidden="true"><Image source={dark} defaultSource={dark} style={size} /></div>
    </div>
  );
}
