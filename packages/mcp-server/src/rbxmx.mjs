import fs from 'node:fs';
import path from 'node:path';

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function unescapeXml(str) {
  return String(str)
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&');
}

function serializeProperty(name, prop) {
  if (prop === null || prop === undefined) return '';
  if (typeof prop === 'string') {
    return `      <string name="${escapeXml(name)}">${escapeXml(prop)}</string>`;
  }
  if (typeof prop === 'boolean') {
    return `      <bool name="${escapeXml(name)}">${prop ? 'true' : 'false'}</bool>`;
  }
  if (typeof prop === 'number') {
    if (Number.isInteger(prop)) {
      return `      <int name="${escapeXml(name)}">${prop}</int>`;
    }
    return `      <float name="${escapeXml(name)}">${prop}</float>`;
  }
  if (typeof prop !== 'object') return '';

  const t = prop.$type;
  if (t === 'ProtectedString' || t === 'Source') {
    const val = String(prop.value ?? '');
    if (!val.includes(']]>')) {
      return `      <ProtectedString name="${escapeXml(name)}"><![CDATA[${val}]]></ProtectedString>`;
    }
    return `      <ProtectedString name="${escapeXml(name)}">${escapeXml(val)}</ProtectedString>`;
  }
  if (t === 'string') {
    return `      <string name="${escapeXml(name)}">${escapeXml(prop.value ?? '')}</string>`;
  }
  if (t === 'bool') {
    return `      <bool name="${escapeXml(name)}">${prop.value ? 'true' : 'false'}</bool>`;
  }
  if (t === 'int') {
    return `      <int name="${escapeXml(name)}">${Math.trunc(Number(prop.value || 0))}</int>`;
  }
  if (t === 'float' || t === 'double') {
    const tag = t === 'double' ? 'double' : 'float';
    return `      <${tag} name="${escapeXml(name)}">${Number(prop.value || 0)}</${tag}>`;
  }
  if (t === 'token' || t === 'Enum') {
    return `      <token name="${escapeXml(name)}">${Math.trunc(Number(prop.value ?? 0))}</token>`;
  }
  if (t === 'Vector3') {
    const x = Number(prop.x ?? 0);
    const y = Number(prop.y ?? 0);
    const z = Number(prop.z ?? 0);
    return [
      `      <Vector3 name="${escapeXml(name)}">`,
      `        <X>${x}</X>`,
      `        <Y>${y}</Y>`,
      `        <Z>${z}</Z>`,
      `      </Vector3>`,
    ].join('\n');
  }
  if (t === 'Vector2') {
    return [
      `      <Vector2 name="${escapeXml(name)}">`,
      `        <X>${Number(prop.x ?? 0)}</X>`,
      `        <Y>${Number(prop.y ?? 0)}</Y>`,
      `      </Vector2>`,
    ].join('\n');
  }
  if (t === 'Color3') {
    return [
      `      <Color3 name="${escapeXml(name)}">`,
      `        <R>${Number(prop.r ?? 1)}</R>`,
      `        <G>${Number(prop.g ?? 1)}</G>`,
      `        <B>${Number(prop.b ?? 1)}</B>`,
      `      </Color3>`,
    ].join('\n');
  }
  if (t === 'CoordinateFrame' || t === 'CFrame') {
    const c = Array.isArray(prop.components) && prop.components.length === 12
      ? prop.components
      : [Number(prop.x ?? 0), Number(prop.y ?? 0), Number(prop.z ?? 0), 1, 0, 0, 0, 1, 0, 0, 0, 1];
    return [
      `      <CoordinateFrame name="${escapeXml(name)}">`,
      `        <X>${c[0]}</X>`,
      `        <Y>${c[1]}</Y>`,
      `        <Z>${c[2]}</Z>`,
      `        <R00>${c[3]}</R00>`,
      `        <R01>${c[4]}</R01>`,
      `        <R02>${c[5]}</R02>`,
      `        <R10>${c[6]}</R10>`,
      `        <R11>${c[7]}</R11>`,
      `        <R12>${c[8]}</R12>`,
      `        <R20>${c[9]}</R20>`,
      `        <R21>${c[10]}</R21>`,
      `        <R22>${c[11]}</R22>`,
      `      </CoordinateFrame>`,
    ].join('\n');
  }
  if (t === 'UDim2') {
    return [
      `      <UDim2 name="${escapeXml(name)}">`,
      `        <XS>${Number(prop.xs ?? 0)}</XS>`,
      `        <XO>${Math.trunc(Number(prop.xo ?? 0))}</XO>`,
      `        <YS>${Number(prop.ys ?? 0)}</YS>`,
      `        <YO>${Math.trunc(Number(prop.yo ?? 0))}</YO>`,
      `      </UDim2>`,
    ].join('\n');
  }
  if (t === 'Content') {
    const url = prop.value || '';
    if (!url) {
      return `      <Content name="${escapeXml(name)}"><null></null></Content>`;
    }
    return `      <Content name="${escapeXml(name)}"><url>${escapeXml(url)}</url></Content>`;
  }
  return '';
}

function serializeItem(node, indentLevel, counter) {
  const indent = '  '.repeat(indentLevel);
  const referent = node.referent || `RBX${counter.value++}`;
  const cls = node.className || 'Folder';
  const props = node.properties || {};
  const lines = [`${indent}<Item class="${escapeXml(cls)}" referent="${escapeXml(referent)}">`, `${indent}  <Properties>`];
  for (const [k, v] of Object.entries(props)) {
    const line = serializeProperty(k, v);
    if (line) {
      lines.push(line.replace(/^ {6}/, `${indent}    `));
    }
  }
  lines.push(`${indent}  </Properties>`);
  const children = Array.isArray(node.children) ? node.children : [];
  for (const child of children) {
    lines.push(serializeItem(child, indentLevel + 1, counter));
  }
  lines.push(`${indent}</Item>`);
  return lines.join('\n');
}

export function treeToRbxmxXml(nodes) {
  const list = Array.isArray(nodes) ? nodes : [nodes];
  const counter = { value: 1 };
  const itemsXml = list.map((n) => serializeItem(n, 1, counter)).join('\n');
  return [
    '<roblox xmlns:xmime="http://www.w3.org/2005/05/xmlmime" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="http://www.roblox.com/roblox.xsd" version="4">',
    '  <External>null</External>',
    '  <External>nil</External>',
    itemsXml,
    '</roblox>',
    '',
  ].join('\n');
}

function readTagNumber(block, tag, fallback = 0) {
  const m = block.match(new RegExp(`<${tag}>([^<]+)</${tag}>`));
  if (!m) return fallback;
  const n = Number(m[1].trim());
  return Number.isFinite(n) ? n : fallback;
}

function parsePropertiesXml(propsInner) {
  const props = {};
  const propPattern = /<([A-Za-z0-9_]+)\s+name="([^"]+)">([\s\S]*?)<\/\1>/g;
  let match;
  while ((match = propPattern.exec(propsInner)) !== null) {
    const [, tag, rawName, body] = match;
    const name = unescapeXml(rawName);
    if (tag === 'string') {
      props[name] = { $type: 'string', value: unescapeXml(body) };
    } else if (tag === 'ProtectedString') {
      const cdata = body.match(/^<!\[CDATA\[([\s\S]*)\]\]>$/);
      props[name] = { $type: 'ProtectedString', value: cdata ? cdata[1] : unescapeXml(body) };
    } else if (tag === 'bool') {
      props[name] = { $type: 'bool', value: body.trim() === 'true' };
    } else if (tag === 'int') {
      props[name] = { $type: 'int', value: Number.parseInt(body.trim(), 10) || 0 };
    } else if (tag === 'float' || tag === 'double') {
      props[name] = { $type: tag, value: Number.parseFloat(body.trim()) || 0 };
    } else if (tag === 'token') {
      props[name] = { $type: 'token', value: Number.parseInt(body.trim(), 10) || 0 };
    } else if (tag === 'Vector3') {
      props[name] = {
        $type: 'Vector3',
        x: readTagNumber(body, 'X'),
        y: readTagNumber(body, 'Y'),
        z: readTagNumber(body, 'Z'),
      };
    } else if (tag === 'Vector2') {
      props[name] = {
        $type: 'Vector2',
        x: readTagNumber(body, 'X'),
        y: readTagNumber(body, 'Y'),
      };
    } else if (tag === 'Color3') {
      props[name] = {
        $type: 'Color3',
        r: readTagNumber(body, 'R', 1),
        g: readTagNumber(body, 'G', 1),
        b: readTagNumber(body, 'B', 1),
      };
    } else if (tag === 'CoordinateFrame') {
      props[name] = {
        $type: 'CFrame',
        components: [
          readTagNumber(body, 'X'),
          readTagNumber(body, 'Y'),
          readTagNumber(body, 'Z'),
          readTagNumber(body, 'R00', 1),
          readTagNumber(body, 'R01', 0),
          readTagNumber(body, 'R02', 0),
          readTagNumber(body, 'R10', 0),
          readTagNumber(body, 'R11', 1),
          readTagNumber(body, 'R12', 0),
          readTagNumber(body, 'R20', 0),
          readTagNumber(body, 'R21', 0),
          readTagNumber(body, 'R22', 1),
        ],
      };
    } else if (tag === 'UDim2') {
      props[name] = {
        $type: 'UDim2',
        xs: readTagNumber(body, 'XS'),
        xo: readTagNumber(body, 'XO'),
        ys: readTagNumber(body, 'YS'),
        yo: readTagNumber(body, 'YO'),
      };
    } else if (tag === 'Content') {
      const urlMatch = body.match(/<url>([\s\S]*?)<\/url>/);
      props[name] = { $type: 'Content', value: urlMatch ? unescapeXml(urlMatch[1]) : '' };
    }
  }
  return props;
}

export function rbxmxXmlToTree(xmlString) {
  const text = String(xmlString || '');
  const roots = [];
  const stack = [];
  const tokenRegex = /<Item\s+([^>]+)>|<\/Item>|<Properties>([\s\S]*?)<\/Properties>/g;

  let m;
  while ((m = tokenRegex.exec(text)) !== null) {
    if (m[0].startsWith('<Item')) {
      const attrs = m[1];
      const classMatch = attrs.match(/class="([^"]+)"/);
      const refMatch = attrs.match(/referent="([^"]+)"/);
      const node = {
        className: classMatch ? unescapeXml(classMatch[1]) : 'Folder',
        referent: refMatch ? unescapeXml(refMatch[1]) : '',
        properties: {},
        children: [],
      };
      if (stack.length > 0) {
        stack[stack.length - 1].children.push(node);
      } else {
        roots.push(node);
      }
      stack.push(node);
    } else if (m[0] === '</Item>') {
      stack.pop();
    } else if (m[2] !== undefined && stack.length > 0) {
      stack[stack.length - 1].properties = parsePropertiesXml(m[2]);
    }
  }
  return roots;
}

export function writeRbxmxFile(filePath, treeNodes) {
  const abs = path.resolve(filePath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const xml = treeToRbxmxXml(treeNodes);
  fs.writeFileSync(abs, xml, 'utf8');
  return { filePath: abs, bytes: Buffer.byteLength(xml, 'utf8') };
}
