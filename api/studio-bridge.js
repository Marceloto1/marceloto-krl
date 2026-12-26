let commandQueue = [];
let lastHeartbeat = null;

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') return res.status(200).end();

    // POST desde tu web Marceloto KRL para encolar una orden al mapa
    if (req.method === 'POST') {
        const { type, name, code, parent, size, position, color } = req.body || {};
        if (!type) return res.status(400).json({ error: 'Falta el campo type' });

        const cmd = {
            id: Date.now().toString(),
            type, // 'create_script' | 'create_part'
            name: name || 'MarcelotoObj',
            code: code || '',
            parent: parent || 'ServerScriptService',
            size: size || [4, 1, 4],
            position: position || [0, 5, 0],
            color: color || [255, 0, 0]
        };
        commandQueue.push(cmd);
        return res.status(200).json({ ok: true, queued: cmd });
    }

    // GET desde el Plugin de Roblox Studio para recibir y limpiar órdenes
    if (req.method === 'GET') {
        if (req.query.status === '1') {
            return res.status(200).json({
                connected: Boolean(lastHeartbeat && Date.now() - lastHeartbeat < 10000),
                lastHeartbeat,
                pending: commandQueue.length
            });
        }
        lastHeartbeat = Date.now();
        const commands = [...commandQueue];
        commandQueue = [];
        return res.status(200).json({ commands });
    }

    return res.status(405).json({ error: 'Método no permitido' });
}
