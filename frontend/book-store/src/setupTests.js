import "@testing-library/jest-dom";
import { TextDecoder, TextEncoder } from "util";

// React Router requires these browser APIs; CRA's version of jsdom omits them.
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;
