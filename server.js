import dotenv from 'dotenv';
dotenv.config(); // OBRIGATÓRIO vir na linha 1 para carregar as chaves do .env

import express from 'express';
import { createClient } from '@supabase/supabase-js';
import path from 'path';
import { fileURLToPath } from 'url';

const app = express();
app.use(express.json());

// Serve os arquivos HTML estáticos automaticamente
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
app.use(express.static(__dirname));

// Garante que o servidor avise se faltarem as chaves
if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) {
    console.error("❌ ERRO CRÍTICO: Chaves do Supabase não encontradas no arquivo .env!");
    process.exit(1);
}

// Conexão direta com o seu banco Supabase
const supabaseClient = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);

// 1. ROTA GET: Buscar e filtrar as solicitações
app.get('/api/solicitacoes', async (req, res) => {
    try {
        const { status } = req.query;
        let query = supabaseClient.from('solicitacoes').select('*').order('created_at', { ascending: false });

        if (status && status !== 'Todos') {
            query = query.eq('status', status);
        }

        const { data, error } = await query;
        if (error) {
            console.error("Erro no Supabase (GET):", error.message);
            return res.status(500).json({ error: error.message });
        }
        res.json(data || []);
    } catch (err) {
        console.error("Erro interno no servidor (GET):", err.message);
        res.status(500).json({ error: err.message });
    }
});

// 2. ROTA POST: Cadastrar nova solicitação
app.post('/api/solicitacoes', async (req, res) => {
    try {
        const { nome_solicitante, bairro, tipo_servico, descricao } = req.body;
        const { data, error } = await supabaseClient
            .from('solicitacoes')
            .insert([{ nome_solicitante, bairro, tipo_servico, descricao }])
            .select();

        if (error) {
            console.error("Erro no Supabase (POST):", error.message);
            return res.status(500).json({ error: error.message });
        }
        res.status(201).json(data[0]);
    } catch (err) {
        console.error("Erro interno no servidor (POST):", err.message);
        res.status(500).json({ error: err.message });
    }
});

// 3. ROTA PUT: Alterar status de uma solicitação existente
app.put('/api/solicitacoes/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const { data, error } = await supabaseClient
            .from('solicitacoes')
            .update({ status })
            .eq('id', id)
            .select();

        if (error) {
            console.error("Erro no Supabase (PUT):", error.message);
            return res.status(500).json({ error: error.message });
        }
        res.json(data[0]);
    } catch (err) {
        console.error("Erro interno no servidor (PUT):", err.message);
        res.status(500).json({ error: err.message });
    }
});

// Rota coringa para garantir que qualquer acesso direto entregue o index.html
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Iniciar servidor local
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`\n🚀 Servidor rodando com sucesso em http://localhost:${PORT}`);
});