#ifndef E3_JSON_MINI_H
#define E3_JSON_MINI_H

#include <cctype>
#include <string>
#include <vector>

namespace e3::jsonmini {

inline std::string escapeString(const std::string& input) {
  std::string out;
  out.reserve(input.size() + 8);
  for (unsigned char ch : input) {
    switch (ch) {
      case '\"': out += "\\\""; break;
      case '\\': out += "\\\\"; break;
      case '\b': out += "\\b"; break;
      case '\f': out += "\\f"; break;
      case '\n': out += "\\n"; break;
      case '\r': out += "\\r"; break;
      case '\t': out += "\\t"; break;
      default:
        if (ch < 0x20) {
          out += ' ';
        } else {
          out.push_back(static_cast<char>(ch));
        }
        break;
    }
  }
  return out;
}

inline size_t skipWhitespace(const std::string& s, size_t pos) {
  while (pos < s.size() && std::isspace(static_cast<unsigned char>(s[pos]))) {
    pos += 1;
  }
  return pos;
}

inline bool parseQuotedString(const std::string& s, size_t& pos, std::string& out) {
  if (pos >= s.size() || s[pos] != '\"') {
    return false;
  }
  pos += 1;
  out.clear();
  while (pos < s.size()) {
    char ch = s[pos++];
    if (ch == '\"') {
      return true;
    }
    if (ch == '\\' && pos < s.size()) {
      char esc = s[pos++];
      switch (esc) {
        case '\"': out.push_back('\"'); break;
        case '\\': out.push_back('\\'); break;
        case '/': out.push_back('/'); break;
        case 'b': out.push_back('\b'); break;
        case 'f': out.push_back('\f'); break;
        case 'n': out.push_back('\n'); break;
        case 'r': out.push_back('\r'); break;
        case 't': out.push_back('\t'); break;
        default: out.push_back(esc); break;
      }
    } else {
      out.push_back(ch);
    }
  }
  return false;
}

inline size_t findValueEnd(const std::string& s, size_t start) {
  if (start >= s.size()) {
    return std::string::npos;
  }
  char first = s[start];
  if (first == '\"') {
    size_t pos = start;
    std::string dummy;
    return parseQuotedString(s, pos, dummy) ? pos : std::string::npos;
  }
  if (first == '{' || first == '[') {
    char openCh = first;
    char closeCh = (first == '{') ? '}' : ']';
    int depth = 0;
    bool inStr = false;
    for (size_t i = start; i < s.size(); ++i) {
      char ch = s[i];
      if (inStr) {
        if (ch == '\\') {
          i += 1;
        } else if (ch == '\"') {
          inStr = false;
        }
        continue;
      }
      if (ch == '\"') {
        inStr = true;
      } else if (ch == openCh) {
        depth += 1;
      } else if (ch == closeCh) {
        depth -= 1;
        if (depth == 0) {
          return i + 1;
        }
      }
    }
    return std::string::npos;
  }
  size_t pos = start;
  while (pos < s.size() && s[pos] != ',' && s[pos] != '}' && s[pos] != ']' &&
         !std::isspace(static_cast<unsigned char>(s[pos]))) {
    pos += 1;
  }
  return pos;
}

/**
 * Finds the raw JSON value substring for a top-level key inside a JSON object.
 */
inline bool extractTopLevelRaw(
    const std::string& json,
    const std::string& targetKey,
    std::string& outRaw) {
  size_t pos = skipWhitespace(json, 0);
  if (pos >= json.size() || json[pos] != '{') {
    return false;
  }
  pos += 1;

  while (pos < json.size()) {
    pos = skipWhitespace(json, pos);
    if (pos >= json.size() || json[pos] == '}') {
      return false;
    }
    if (json[pos] == ',') {
      pos += 1;
      continue;
    }

    std::string key;
    if (!parseQuotedString(json, pos, key)) {
      return false;
    }

    pos = skipWhitespace(json, pos);
    if (pos >= json.size() || json[pos] != ':') {
      return false;
    }
    pos = skipWhitespace(json, pos + 1);

    size_t valEnd = findValueEnd(json, pos);
    if (valEnd == std::string::npos) {
      return false;
    }

    if (key == targetKey) {
      outRaw = json.substr(pos, valEnd - pos);
      return true;
    }
    pos = valEnd;
  }
  return false;
}

inline bool extractTopLevelString(
    const std::string& json,
    const std::string& key,
    std::string& outValue) {
  std::string raw;
  if (!extractTopLevelRaw(json, key, raw)) {
    return false;
  }
  size_t pos = 0;
  return parseQuotedString(raw, pos, outValue);
}

inline bool extractTopLevelBool(
    const std::string& json,
    const std::string& key,
    bool& outValue) {
  std::string raw;
  if (!extractTopLevelRaw(json, key, raw)) {
    return false;
  }
  if (raw == "true") {
    outValue = true;
    return true;
  }
  if (raw == "false") {
    outValue = false;
    return true;
  }
  return false;
}

inline bool extractTopLevelInt(
    const std::string& json,
    const std::string& key,
    int& outValue) {
  std::string raw;
  if (!extractTopLevelRaw(json, key, raw)) {
    return false;
  }
  try {
    outValue = std::stoi(raw);
    return true;
  } catch (...) {
    return false;
  }
}

inline bool extractTopLevelIntArray(
    const std::string& json,
    const std::string& key,
    std::vector<int>& outValues) {
  outValues.clear();
  std::string raw;
  if (!extractTopLevelRaw(json, key, raw)) {
    return false;
  }
  if (raw.size() < 2 || raw.front() != '[' || raw.back() != ']') {
    return false;
  }
  size_t pos = 1;
  while (pos < raw.size() - 1) {
    pos = skipWhitespace(raw, pos);
    if (pos >= raw.size() - 1) {
      break;
    }
    if (raw[pos] == ',') {
      pos += 1;
      continue;
    }
    size_t end = pos;
    while (end < raw.size() - 1 && (std::isdigit(static_cast<unsigned char>(raw[end])) || raw[end] == '-')) {
      end += 1;
    }
    if (end == pos) {
      return false;
    }
    try {
      outValues.push_back(std::stoi(raw.substr(pos, end - pos)));
    } catch (...) {
      return false;
    }
    pos = end;
  }
  return true;
}

} // namespace e3::jsonmini

#endif // E3_JSON_MINI_H
