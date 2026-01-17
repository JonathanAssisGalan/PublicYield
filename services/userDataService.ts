import { supabase } from './supabaseClient';
import { Bond } from '../types';

/**
 * Saves a custom bond to the 'user_bonds' table in Supabase.
 * We store the entire bond object as JSON in a 'bond_data' column.
 */
export const saveUserBond = async (userId: string, bond: Bond): Promise<{ success: boolean; error?: any }> => {
  try {
    const { error } = await supabase
      .from('user_bonds')
      .insert([
        { 
          user_id: userId, 
          bond_data: bond 
        }
      ]);

    if (error) throw error;
    return { success: true };
  } catch (error) {
    console.error('Error saving user bond:', error);
    return { success: false, error };
  }
};

/**
 * Fetches all custom bonds for a specific user.
 */
export const getUserBonds = async (userId: string): Promise<Bond[]> => {
  try {
    const { data, error } = await supabase
      .from('user_bonds')
      .select('bond_data')
      .eq('user_id', userId);

    if (error) throw error;

    // Map the rows back to Bond objects
    return data.map((row: any) => row.bond_data as Bond);
  } catch (error) {
    console.error('Error fetching user bonds:', error);
    return [];
  }
};